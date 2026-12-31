(function () {
  "use strict";

  function applyTheme(theme) {
    var root = document.documentElement;
    root.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
      btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
  }

  function initTheme() {
    var saved = "";
    try {
      saved = localStorage.getItem("fundingedge-theme") || "";
    } catch (e) {}
    var initial = saved === "dark" || saved === "light"
      ? saved
      : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    applyTheme(initial);
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        try {
          localStorage.setItem("fundingedge-theme", next);
        } catch (e) {}
        applyTheme(next);
      });
    });
  }

  function num(id, fallback) {
    var el = document.getElementById(id);
    if (!el) return fallback;
    var v = parseFloat(el.value);
    return Number.isFinite(v) ? v : fallback;
  }

  function setText(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    if (cls !== undefined) {
      el.className = cls;
    }
  }

  function fmtUsd(v) {
    return (v < 0 ? "-$" : "$") + Math.abs(v).toFixed(2);
  }

  function fmtSignedUsd(v) {
    var sign = v > 0 ? "+" : (v < 0 ? "-" : "");
    return sign + "$" + Math.abs(v).toFixed(2);
  }

  function fmtPct(v, digits) {
    var d = digits === undefined ? 2 : digits;
    return v.toFixed(d) + "%";
  }

  function fmtSignedPct(v, digits) {
    var d = digits === undefined ? 2 : digits;
    return (v > 0 ? "+" : "") + v.toFixed(d) + "%";
  }

  // Homepage quick funding carry preview
  function initQuickCarry() {
    var rateEl = document.getElementById("qc-rate");
    if (!rateEl) return;
    function update() {
      var ratePct = num("qc-rate", 0.01);
      var intervalH = Math.max(1, num("qc-interval", 8));
      var notional = Math.max(100, num("qc-notional", 10000));
      var days = Math.max(1, num("qc-days", 30));
      var side = document.getElementById("qc-side") ? document.getElementById("qc-side").value : "short";
      var periodsPerDay = 24 / intervalH;
      var signedRate = (side === "short" ? 1 : -1) * (ratePct / 100);
      var dailyCash = notional * signedRate * periodsPerDay;
      var periodCash = dailyCash * days;
      var aprPct = signedRate * periodsPerDay * 365 * 100;
      var apyPct = (Math.pow(Math.max(0.01, 1 + signedRate), periodsPerDay * 365) - 1) * 100;
      setText("qc-apr", fmtSignedPct(aprPct, 2), "metric-val " + (aprPct >= 0 ? "pos" : "neg"));
      setText("qc-apy", fmtSignedPct(Math.max(-99.9, Math.min(9999, apyPct)), 2), "metric-val " + (apyPct >= 0 ? "pos" : "neg"));
      setText("qc-cash", fmtSignedUsd(periodCash), "metric-val " + (periodCash >= 0 ? "pos" : "neg"));
    }
    ["qc-rate", "qc-interval", "qc-notional", "qc-days", "qc-side"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", update);
        el.addEventListener("change", update);
      }
    });
    update();
  }

  // Dedicated Funding Rate Carry & Negative Bleed Calculator
  function initFundingCarry() {
    var rEl = document.getElementById("fc-rate");
    if (!rEl) return;
    var presets = {
      btc: { rate: "0.010", interval: "8", notional: "25000", days: "30", fees: "10", side: "short" },
      eth: { rate: "0.015", interval: "8", notional: "25000", days: "30", fees: "10", side: "short" },
      alt: { rate: "0.045", interval: "4", notional: "10000", days: "14", fees: "14", side: "short" },
      bleed: { rate: "-0.060", interval: "4", notional: "10000", days: "14", fees: "14", side: "short" }
    };

    function applyPreset(key) {
      var p = presets[key];
      if (!p) return;
      document.getElementById("fc-rate").value = p.rate;
      document.getElementById("fc-interval").value = p.interval;
      document.getElementById("fc-notional").value = p.notional;
      document.getElementById("fc-days").value = p.days;
      document.getElementById("fc-fees").value = p.fees;
      document.getElementById("fc-side").value = p.side;
      update();
    }

    function update() {
      var ratePct = num("fc-rate", 0.01);
      var intervalH = Math.max(1, num("fc-interval", 8));
      var notional = Math.max(100, num("fc-notional", 25000));
      var days = Math.max(1, num("fc-days", 30));
      var feeBps = Math.max(0, num("fc-fees", 10));
      var side = document.getElementById("fc-side").value;

      var perDay = 24 / intervalH;
      var signed = (side === "short" ? 1 : -1) * (ratePct / 100);
      var apr = signed * perDay * 365 * 100;
      var apy = (Math.pow(Math.max(0.01, 1 + signed), perDay * 365) - 1) * 100;
      var grossCarry = notional * signed * perDay * days;
      var feeCost = notional * (feeBps / 10000);
      var netCarry = grossCarry - feeCost;
      var dailyCash = notional * signed * perDay;
      var beDays = dailyCash > 0 ? (feeCost / dailyCash) : Infinity;

      setText("fc-apr", fmtSignedPct(apr, 2), "metric-val " + (apr >= 0 ? "pos" : "neg"));
      setText("fc-apy", fmtSignedPct(Math.max(-99.9, Math.min(9999, apy)), 2), "metric-val " + (apy >= 0 ? "pos" : "neg"));
      setText("fc-gross", fmtSignedUsd(grossCarry), "metric-val " + (grossCarry >= 0 ? "pos" : "neg"));
      setText("fc-fee-cost", fmtUsd(feeCost));
      setText("fc-net", fmtSignedUsd(netCarry), "metric-val " + (netCarry >= 0 ? "pos" : "neg"));
      setText("fc-breakeven", Number.isFinite(beDays) ? beDays.toFixed(1) + " days" : "Never");

      var banner = document.getElementById("fc-status");
      if (banner) {
        if (dailyCash < 0) {
          banner.className = "callout callout-risk";
          banner.textContent = "NEGATIVE CARRY: Your position pays " + fmtUsd(Math.abs(dailyCash)) + " per day in funding drag before fees and slippage.";
        } else if (netCarry <= 0) {
          banner.className = "callout callout-warn";
          banner.textContent = "FEE DRAG WARNING: Positive funding does not yet recover round-trip fees within " + days + " days (breakeven: " + (Number.isFinite(beDays) ? beDays.toFixed(1) + " days" : "N/A") + ").";
        } else {
          banner.className = "callout callout-ok";
          banner.textContent = "POSITIVE NET CARRY: Collects " + fmtUsd(dailyCash) + "/day and clears round-trip execution fees in " + beDays.toFixed(1) + " days.";
        }
      }

      var chart = document.getElementById("fc-chart");
      if (chart) {
        var horizons = [1, 7, 14, 30, 60, 90];
        var vals = horizons.map(function (d) { return notional * signed * perDay * d - feeCost; });
        var maxAbs = Math.max(10, Math.max.apply(null, vals.map(Math.abs)));
        chart.innerHTML = horizons.map(function (d, i) {
          var v = vals[i];
          var h = Math.max(4, Math.round((Math.abs(v) / maxAbs) * 92));
          var cls = v >= 0 ? "bar-fill pos" : "bar-fill neg";
          return '<div class="bar-col"><span>' + fmtSignedUsd(v) + '</span><div class="' + cls + '" style="height:' + h + 'px"></div><span>' + d + 'd</span></div>';
        }).join("");
      }
    }

    document.querySelectorAll("[data-fc-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyPreset(btn.getAttribute("data-fc-preset"));
      });
    });
    ["fc-rate", "fc-interval", "fc-notional", "fc-days", "fc-fees", "fc-side"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", update);
        el.addEventListener("change", update);
      }
    });
    update();
  }

  // Perp vs CFD All-In Execution Cost Comparator
  function initPerpCfd() {
    var notEl = document.getElementById("pc-notional");
    if (!notEl) return;
    function update() {
      var notional = Math.max(100, num("pc-notional", 20000));
      var days = Math.max(0.5, num("pc-days", 14));
      var perpFeeBps = Math.max(0, num("pc-perp-fee", 10));
      var perpSpreadBps = Math.max(0, num("pc-perp-spread", 2));
      var perpFundDayPct = num("pc-perp-fund", 0.03);
      var cfdFeeBps = Math.max(0, num("pc-cfd-fee", 4));
      var cfdSpreadBps = Math.max(0, num("pc-cfd-spread", 12));
      var cfdSwapDayPct = num("pc-cfd-swap", 0.02);

      var perpExec = notional * ((perpFeeBps + perpSpreadBps) / 10000);
      var perpCarry = notional * (perpFundDayPct / 100) * days;
      var perpTotal = perpExec + perpCarry;

      var cfdExec = notional * ((cfdFeeBps + cfdSpreadBps) / 10000);
      var cfdCarry = notional * (cfdSwapDayPct / 100) * days;
      var cfdTotal = cfdExec + cfdCarry;

      var diff = cfdTotal - perpTotal;
      var perDayDelta = notional * ((cfdSwapDayPct - perpFundDayPct) / 100);
      var crossover = Math.abs(perDayDelta) > 1e-6 ? (perpExec - cfdExec) / perDayDelta : NaN;

      setText("pc-perp-exec", fmtUsd(perpExec));
      setText("pc-perp-carry", fmtSignedUsd(perpCarry));
      setText("pc-perp-total", fmtSignedUsd(perpTotal), "metric-val " + (perpTotal <= cfdTotal ? "pos" : "warn"));
      setText("pc-cfd-exec", fmtUsd(cfdExec));
      setText("pc-cfd-carry", fmtSignedUsd(cfdCarry));
      setText("pc-cfd-total", fmtSignedUsd(cfdTotal), "metric-val " + (cfdTotal < perpTotal ? "pos" : "warn"));
      setText("pc-winner", diff > 0 ? "Perp cheaper by " + fmtUsd(diff) : (diff < 0 ? "CFD cheaper by " + fmtUsd(-diff) : "Identical cost"));
      setText("pc-cross", Number.isFinite(crossover) && crossover > 0 ? crossover.toFixed(1) + " days" : "No crossover");

      var box = document.getElementById("pc-verdict");
      if (box) {
        if (perpTotal < cfdTotal) {
          box.className = "callout callout-ok";
          box.textContent = "Perpetual venue saves " + fmtUsd(diff) + " over " + days + " days (" + fmtPct((diff / notional) * 100, 3) + " of notional).";
        } else if (cfdTotal < perpTotal) {
          box.className = "callout callout-warn";
          box.textContent = "CFD/Swap venue saves " + fmtUsd(-diff) + " over " + days + " days despite wider entry spread, driven by lower overnight carry.";
        } else {
          box.className = "callout";
          box.textContent = "Both venues have identical total modeled cost for this horizon.";
        }
      }
    }
    ["pc-notional", "pc-days", "pc-perp-fee", "pc-perp-spread", "pc-perp-fund", "pc-cfd-fee", "pc-cfd-spread", "pc-cfd-swap"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", update);
    });
    update();
  }

  // Dual-Currency & Covered Option Yield Calculator
  function initDualCurrency() {
    var spotEl = document.getElementById("dc-spot");
    if (!spotEl) return;
    function update() {
      var spot = Math.max(0.01, num("dc-spot", 85000));
      var strike = Math.max(0.01, num("dc-strike", 90000));
      var days = Math.max(1, num("dc-days", 14));
      var aprPct = Math.max(0, num("dc-apr", 28));
      var capital = Math.max(100, num("dc-capital", 10000));
      var mode = document.getElementById("dc-mode").value;
      var settlePrice = Math.max(0.01, num("dc-settle", 82000));

      var premiumRate = (aprPct / 100) * (days / 365);
      var premiumUsd = capital * premiumRate;
      var finalUsd = capital + premiumUsd;
      var assigned = mode === "buy-low" ? (settlePrice <= strike) : (settlePrice >= strike);
      var netUsd = finalUsd;
      var vsHoldUsd = 0;

      if (mode === "buy-low") {
        // Depositing quote USD to earn yield or buy base at strike
        var bePrice = strike * (1 - premiumRate);
        if (assigned) {
          var coins = (capital * (1 + premiumRate)) / strike;
          netUsd = coins * settlePrice;
        }
        vsHoldUsd = netUsd - capital;
        setText("dc-breakeven", "$" + bePrice.toFixed(2));
        setText("dc-otm", fmtPct(((spot - strike) / spot) * 100, 2));
      } else {
        // Depositing base coins (worth capital at spot) to sell high at strike
        var coinsIn = capital / spot;
        var bePriceHigh = spot / (1 + premiumRate);
        var hodlVal = coinsIn * settlePrice;
        if (assigned) {
          netUsd = coinsIn * (1 + premiumRate) * strike;
        } else {
          netUsd = coinsIn * (1 + premiumRate) * settlePrice;
        }
        vsHoldUsd = netUsd - hodlVal;
        setText("dc-breakeven", "$" + bePriceHigh.toFixed(2));
        setText("dc-otm", fmtPct(((strike - spot) / spot) * 100, 2));
      }

      var pnlUsd = netUsd - capital;
      setText("dc-premium", fmtUsd(premiumUsd));
      setText("dc-assigned", assigned ? "ASSIGNED" : "UNASSIGNED", "metric-val " + (assigned ? "warn" : "pos"));
      setText("dc-pnl", fmtSignedUsd(pnlUsd), "metric-val " + (pnlUsd >= 0 ? "pos" : "neg"));
      setText("dc-vs-hold", fmtSignedUsd(vsHoldUsd), "metric-val " + (vsHoldUsd >= 0 ? "pos" : "neg"));

      var box = document.getElementById("dc-verdict");
      if (box) {
        if (assigned && vsHoldUsd < 0) {
          box.className = "callout callout-risk";
          box.textContent = "ASSIGNMENT DRAG: Option exercise underperforms passive holding by " + fmtUsd(-vsHoldUsd) + " at settlement $" + settlePrice.toFixed(2) + ".";
        } else {
          box.className = "callout callout-ok";
          box.textContent = "OUTPERFORMS AT SETTLEMENT: Strategy adds " + fmtSignedUsd(vsHoldUsd) + " relative to holding the deposited asset through $" + settlePrice.toFixed(2) + ".";
        }
      }
    }
    ["dc-spot", "dc-strike", "dc-days", "dc-apr", "dc-capital", "dc-mode", "dc-settle"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", update);
        el.addEventListener("change", update);
      }
    });
    update();
  }

  // Delta-Neutral Cash-and-Carry Basis Sizer
  function initBasisSizer() {
    var capEl = document.getElementById("bs-capital");
    if (!capEl) return;
    function update() {
      var totalCap = Math.max(200, num("bs-capital", 20000));
      var lev = Math.max(1, Math.min(20, num("bs-lev", 3)));
      var fund8hPct = num("bs-fund", 0.015);
      var basisBps = num("bs-basis", 35);
      var feeBps = Math.max(0, num("bs-fees", 16));
      var days = Math.max(1, num("bs-days", 30));
      var maintMarginPct = Math.max(0.5, num("bs-mmr", 1.0));

      // Split totalCap = spotLeg + marginLeg where marginLeg = spotLeg / lev
      var notional = totalCap * (lev / (1 + lev));
      var marginLeg = totalCap - notional;
      var liqMovePct = ((1 / lev) - (maintMarginPct / 100)) * 100;
      var grossFund = notional * (fund8hPct / 100) * 3 * days;
      var basisUsd = notional * (basisBps / 10000);
      var feeUsd = notional * (feeBps / 10000);
      var netUsd = grossFund + basisUsd - feeUsd;
      var netApr = (netUsd / totalCap) * (365 / days) * 100;

      setText("bs-notional", fmtUsd(notional));
      setText("bs-margin", fmtUsd(marginLeg));
      setText("bs-liq", fmtPct(Math.max(0, liqMovePct), 1), "metric-val " + (liqMovePct >= 20 ? "pos" : (liqMovePct >= 10 ? "warn" : "neg")));
      setText("bs-net", fmtSignedUsd(netUsd), "metric-val " + (netUsd >= 0 ? "pos" : "neg"));
      setText("bs-apr", fmtSignedPct(netApr, 2), "metric-val " + (netApr >= 0 ? "pos" : "neg"));

      var box = document.getElementById("bs-verdict");
      if (box) {
        if (liqMovePct < 15) {
          box.className = "callout callout-risk";
          box.textContent = "LIQUIDATION RISK: Short perp leg is only " + liqMovePct.toFixed(1) + "% from liquidation. Reduce leverage or keep extra transfer margin.";
        } else if (netApr <= 0) {
          box.className = "callout callout-warn";
          box.textContent = "NEGATIVE NET APR: Round-trip fees and funding do not clear zero over " + days + " days.";
        } else {
          box.className = "callout callout-ok";
          box.textContent = "BALANCED BASIS ALLOCATION: +" + netApr.toFixed(2) + "% annualized on total capital with " + liqMovePct.toFixed(1) + "% upward move buffer.";
        }
      }
    }
    ["bs-capital", "bs-lev", "bs-fund", "bs-basis", "bs-fees", "bs-days", "bs-mmr"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", update);
    });
    update();
  }

  // Honest monetization modal wiring
  function initMonetization() {
    var cfg = window.FUNDINGEDGE_MONETIZATION;
    if (!cfg) return;

    var modal = document.getElementById("checkout-modal");
    var mTitle = document.getElementById("modal-title");
    var mBody = document.getElementById("modal-body");
    var mClose = document.getElementById("modal-close");

    function showPending(title, note) {
      if (!modal) return;
      mTitle.textContent = title + " — Pending Activation";
      mBody.textContent = note + " No payment has been charged and no fake order was created.";
      modal.classList.add("open");
    }

    if (mClose && modal) {
      mClose.addEventListener("click", function () { modal.classList.remove("open"); });
      modal.addEventListener("click", function (ev) {
        if (ev.target === modal) modal.classList.remove("open");
      });
    }

    document.querySelectorAll("[data-checkout]").forEach(function (btn) {
      var key = btn.getAttribute("data-checkout");
      var item = cfg.checkouts && cfg.checkouts[key];
      if (!item) return;
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        if (item.activated && item.url) {
          window.open(item.url, "_blank", "noopener,noreferrer");
        } else if (item.activated && item.address) {
          showPending(item.label, "Send " + item.priceUsd + " USDC on " + item.network + " to: " + item.address);
        } else {
          showPending(item.label, item.note || "This checkout rail is not yet live.");
        }
      });
    });

    var affGrid = document.getElementById("affiliate-grid");
    if (affGrid && Array.isArray(cfg.affiliates)) {
      affGrid.innerHTML = cfg.affiliates.map(function (a) {
        var actionHtml = a.activated && a.url
          ? '<a class="btn" href="' + a.url + '" target="_blank" rel="sponsored noopener noreferrer">Visit Partner</a>'
          : '<button type="button" class="btn" data-partner-pending="' + a.name + '">Pending Partner Link</button>';
        return (
          '<article class="card">' +
          '<span class="badge badge-info">' + a.category + '</span>' +
          '<h3 class="spaced-top-sm">' + a.name + '</h3>' +
          '<p class="muted-copy">' + a.desc + '</p>' +
          actionHtml +
          '</article>'
        );
      }).join("");
      affGrid.querySelectorAll("[data-partner-pending]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          showPending(btn.getAttribute("data-partner-pending"), "Affiliate partner link will appear here after commercial approval.");
        });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initQuickCarry();
    initFundingCarry();
    initPerpCfd();
    initDualCurrency();
    initBasisSizer();
    initMonetization();
  });
})();
