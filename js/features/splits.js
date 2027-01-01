// ─────────────────────────────────────────
//  Split + Balances maths (pure, no DOM)
//  CoupleSpend — W2
//  Browser global: window.SplitsCalc / window.BalancesCalc
//  Node (tests):   module.exports = { SplitsCalc, BalancesCalc }
//  All money handled in integer cents to avoid float drift.
// ─────────────────────────────────────────

(function (root) {
  'use strict';

  function toCents(amount) {
    return Math.round((Number(amount) || 0) * 100);
  }
  function fromCents(cents) {
    return Math.round(cents) / 100;
  }

  const SplitsCalc = {
    /**
     * Compute per-member share amounts for one expense.
     * @param {number} amount total expense (>0)
     * @param {string} mode 'equal'|'percent'|'exact'|'shares'|'personal'
     * @param {Array<{uid:string, checked:boolean, weight:number}>} entries
     * @param {string} paidById uid of the payer (rounding remainder goes here if included)
     * @returns {Object<string,number>} {uid: shareAmount} summing exactly to amount
     * Throws Error with user-readable message on invalid input.
     */
    computeShares(amount, mode, entries, paidById) {
      const totalCents = toCents(amount);
      if (!totalCents || totalCents <= 0) throw new Error('Enter an amount greater than 0');
      const list = (entries || []).filter(e => e && e.uid && e.checked);
      if (mode === 'personal' || !list.length) {
        if (!paidById) throw new Error('Payer is required');
        return { [paidById]: fromCents(totalCents) };
      }

      const sharesC = {};
      if (mode === 'equal') {
        const each = Math.floor(totalCents / list.length);
        list.forEach(e => { sharesC[e.uid] = each; });
      } else if (mode === 'percent') {
        const sumPct = list.reduce((s, e) => s + (Number(e.weight) || 0), 0);
        if (Math.abs(sumPct - 100) > 0.001) {
          throw new Error(`Percentages must add up to 100 (now ${round2(sumPct)})`);
        }
        list.forEach(e => {
          sharesC[e.uid] = Math.round(totalCents * (Number(e.weight) || 0) / 100);
        });
      } else if (mode === 'exact') {
        let sum = 0;
        list.forEach(e => {
          const c = toCents(e.weight);
          if (c < 0) throw new Error('Exact amounts cannot be negative');
          sharesC[e.uid] = c; sum += c;
        });
        if (sum !== totalCents) {
          throw new Error(`Exact amounts must add up to ${fromCents(totalCents)} (now ${fromCents(sum)})`);
        }
        const out = {};
        Object.keys(sharesC).forEach(u => { out[u] = fromCents(sharesC[u]); });
        return out;
      } else if (mode === 'shares') {
        const totalW = list.reduce((s, e) => s + (Number(e.weight) || 0), 0);
        if (!(totalW > 0)) throw new Error('Enter shares greater than 0');
        list.forEach(e => {
          sharesC[e.uid] = Math.round(totalCents * (Number(e.weight) || 0) / totalW);
        });
      } else {
        throw new Error(`Unknown split mode: ${mode}`);
      }

      // Rounding remainder → payer if included, else first checked member.
      const assigned = Object.values(sharesC).reduce((s, v) => s + v, 0);
      const diff = totalCents - assigned;
      if (diff !== 0) {
        const target = sharesC[paidById] !== undefined ? paidById : list[0].uid;
        sharesC[target] += diff;
        if (sharesC[target] < 0) sharesC[target] = 0; // diff is a few cents; guard only
      }
      const out = {};
      Object.keys(sharesC).forEach(u => { out[u] = fromCents(sharesC[u]); });
      return out;
    },

    /** Human summary e.g. "Equal · 2 people" / "60/40 by %". */
    describe(mode, splits) {
      const n = splits ? Object.keys(splits).length : 0;
      if (!n || n === 1) return 'Personal';
      if (mode === 'percent') return 'By %';
      if (mode === 'exact') return 'Exact amounts';
      if (mode === 'shares') return 'By shares';
      return `Equal · ${n} people`;
    }
  };

  function round2(n) { return Math.round(n * 100) / 100; }

  const BalancesCalc = {
    /**
     * Net balance per member for a set of (already space- and
     * month-filtered) transactions + settlements.
     * Positive net = this member should RECEIVE money overall.
     * Only expense txns WITH a splits object count (legacy txns without
     * splits are excluded so history never retroactively creates debt).
     * Private txns are excluded (callers also filter them out entirely).
     * @returns {Object<string,number>} {uid: netAmount}
     */
    computeNets(txns, settlements, memberIds) {
      const netsC = {};
      (memberIds || []).forEach(u => { netsC[u] = 0; });
      const ensure = u => { if (netsC[u] === undefined) netsC[u] = 0; };

      (txns || []).forEach(t => {
        if (!t || t.type !== 'expense' || t.isPrivate || t.isTransfer) return;
        const splits = t.splits;
        if (!splits || typeof splits !== 'object') return;
        const uids = Object.keys(splits);
        if (!uids.length) return;
        const payer = t.paidBy || t.userId;
        if (!payer) return;
        ensure(payer);
        netsC[payer] += toCents(t.amount);
        uids.forEach(u => { ensure(u); netsC[u] -= toCents(splits[u]); });
      });

      (settlements || []).forEach(s => {
        if (!s || !s.fromId || !s.toId) return;
        ensure(s.fromId); ensure(s.toId);
        const c = toCents(s.amount);
        netsC[s.fromId] += c; // debtor paid -> debt shrinks toward 0
        netsC[s.toId] -= c;   // creditor received -> credit shrinks toward 0
      });

      const out = {};
      Object.keys(netsC).forEach(u => { out[u] = fromCents(netsC[u]); });
      return out;
    },

    /**
     * Greedy fewest-payments simplification.
     * @returns {Array<{fromId,toId,amount}>} debtors pay creditors directly.
     */
    simplifyDebts(nets) {
      const creditors = [];
      const debtors = [];
      Object.keys(nets || {}).forEach(u => {
        const c = toCents(nets[u]);
        if (c > 0) creditors.push({ uid: u, cents: c });
        else if (c < 0) debtors.push({ uid: u, cents: -c });
      });
      creditors.sort((a, b) => b.cents - a.cents);
      debtors.sort((a, b) => b.cents - a.cents);
      const out = [];
      let i = 0, j = 0;
      while (i < debtors.length && j < creditors.length) {
        const pay = Math.min(debtors[i].cents, creditors[j].cents);
        if (pay > 0) {
          out.push({ fromId: debtors[i].uid, toId: creditors[j].uid, amount: fromCents(pay) });
        }
        debtors[i].cents -= pay;
        creditors[j].cents -= pay;
        if (debtors[i].cents === 0) i++;
        if (creditors[j].cents === 0) j++;
      }
      return out;
    },

    /**
     * Per-member paid / share / net totals (for Balances screen).
     * @returns {Object<string,{paid:number,share:number,net:number}>}
     */
    perMember(txns, settlements, memberIds) {
      const stats = {};
      (memberIds || []).forEach(u => { stats[u] = { paidC: 0, shareC: 0, settleInC: 0, settleOutC: 0 }; });
      const ensure = u => { if (!stats[u]) stats[u] = { paidC: 0, shareC: 0, settleInC: 0, settleOutC: 0 }; };
      (txns || []).forEach(t => {
        if (!t || t.type !== 'expense' || t.isPrivate || t.isTransfer) return;
        if (!t.splits || typeof t.splits !== 'object') return;
        const payer = t.paidBy || t.userId;
        if (payer) { ensure(payer); stats[payer].paidC += toCents(t.amount); }
        Object.keys(t.splits).forEach(u => { ensure(u); stats[u].shareC += toCents(t.splits[u]); });
      });
      (settlements || []).forEach(s => {
        if (!s) return;
        if (s.toId) { ensure(s.toId); stats[s.toId].settleInC += toCents(s.amount); }
        if (s.fromId) { ensure(s.fromId); stats[s.fromId].settleOutC += toCents(s.amount); }
      });
      const out = {};
      Object.keys(stats).forEach(u => {
        const s = stats[u];
        out[u] = {
          paid: fromCents(s.paidC), share: fromCents(s.shareC),
          net: fromCents(s.paidC - s.shareC + s.settleOutC - s.settleInC)
        };
      });
      return out;
    }
  };

  const api = { SplitsCalc, BalancesCalc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { root.SplitsCalc = SplitsCalc; root.BalancesCalc = BalancesCalc; }
})(typeof window !== 'undefined' ? window : globalThis);
