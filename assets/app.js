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

  // Honest monetization + live instant USDC checkout modal wiring
  function initMonetization() {
    var cfg = window.FUNDINGEDGE_MONETIZATION;
    if (!cfg) return;

    var modal = document.getElementById("checkout-modal");
    var mTitle = document.getElementById("modal-title");
    var mBody = document.getElementById("modal-body");
    var mClose = document.getElementById("modal-close");

    function clearDynamic() {
      var prev = document.getElementById("usdc-dynamic-box");
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    }

    function showPending(title, note) {
      if (!modal) return;
      clearDynamic();
      mTitle.textContent = title + " — Pending Activation";
      mBody.textContent = note + " No payment has been charged and no fake order was created.";
      modal.classList.add("open");
    }

    function showUsdcCheckout(key, item) {
      if (!modal) return;
      clearDynamic();
      var isSol = key.toLowerCase().indexOf("solana") >= 0 || (item.network || "").toLowerCase().indexOf("solana") >= 0;
      var netKey = isSol ? "solana" : "polygon";
      var productId = item.productId || cfg.productId || "fundingedge";
      var verifyUrl = cfg.verifyApiUrl || "";
      var supportEmail = cfg.supportEmail || "support@fundingedgetools.com";
      var minAmt = Number(item.minUsd || (Number(item.priceUsd || 29) - 0.5)).toFixed(2);

      mTitle.textContent = item.label || "Instant USDC Checkout";
      mBody.textContent = "Send $" + item.priceUsd + " USDC on " + item.network + " to the address below, then paste your transaction hash to verify on-chain and unlock instant download.";

      var wrap = document.createElement("div");
      wrap.id = "usdc-dynamic-box";
      wrap.className = "usdc-box";

      var addrLbl = document.createElement("label");
      addrLbl.className = "usdc-label";
      addrLbl.setAttribute("for", "usdc-addr-input");
      addrLbl.textContent = item.network + " receiving address";
      wrap.appendChild(addrLbl);

      var addrRow = document.createElement("div");
      addrRow.className = "usdc-addr-row";
      var addrInp = document.createElement("input");
      addrInp.id = "usdc-addr-input";
      addrInp.type = "text";
      addrInp.readOnly = true;
      addrInp.value = item.address;
      addrRow.appendChild(addrInp);

      var copyBtn = document.createElement("button");
      copyBtn.id = "usdc-copy-btn";
      copyBtn.type = "button";
      copyBtn.className = "btn";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", function () {
        var val = addrInp.value;
        function done() {
          copyBtn.textContent = "Copied";
          setTimeout(function () { copyBtn.textContent = "Copy"; }, 1500);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(done).catch(function () {
            addrInp.select();
            try { document.execCommand("copy"); } catch (e) {}
            done();
          });
        } else {
          addrInp.select();
          try { document.execCommand("copy"); } catch (e) {}
          done();
        }
      });
      addrRow.appendChild(copyBtn);
      wrap.appendChild(addrRow);

      var txLbl = document.createElement("label");
      txLbl.className = "usdc-label";
      txLbl.setAttribute("for", "usdc-tx-input");
      txLbl.textContent = isSol ? "Solana transaction signature" : "Polygon transaction hash (0x...)";
      wrap.appendChild(txLbl);

      var txInp = document.createElement("input");
      txInp.id = "usdc-tx-input";
      txInp.className = "usdc-input";
      txInp.type = "text";
      txInp.placeholder = isSol ? "Paste base58 signature after sending" : "0x... (66 characters)";
      wrap.appendChild(txInp);

      var emailInp = document.createElement("input");
      emailInp.id = "usdc-email-input";
      emailInp.className = "usdc-input";
      emailInp.type = "email";
      emailInp.placeholder = "Optional receipt email (for manual support)";
      wrap.appendChild(emailInp);

      var verifyBtn = document.createElement("button");
      verifyBtn.id = "usdc-verify-btn";
      verifyBtn.type = "button";
      verifyBtn.className = "btn btn-primary";
      verifyBtn.textContent = "Verify Payment & Unlock Download";
      wrap.appendChild(verifyBtn);

      var statusBox = document.createElement("div");
      statusBox.id = "usdc-status-box";
      statusBox.className = "callout";
      statusBox.textContent = "Minimum accepted: $" + minAmt + " USDC. Support: " + supportEmail + ".";
      wrap.appendChild(statusBox);

      verifyBtn.addEventListener("click", function () {
        var tx = (txInp.value || "").trim();
        var email = (emailInp.value || "").trim();
        if (!tx) {
          statusBox.className = "callout callout-risk";
          statusBox.textContent = "Enter your transaction hash first. No order has been created.";
          return;
        }
        if (!verifyUrl) {
          statusBox.className = "callout callout-warn";
          statusBox.textContent = "Automated verification endpoint is offline. Email " + supportEmail + " with txHash " + tx + ".";
          return;
        }
        verifyBtn.disabled = true;
        verifyBtn.textContent = "Checking on-chain...";
        statusBox.className = "callout";
        statusBox.textContent = "Querying " + item.network + " mainnet...";

        fetch(verifyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product: productId, network: netKey, tx_hash: tx, email: email })
        })
          .then(function (resp) {
            return resp.json().then(function (data) { return { ok: resp.ok, status: resp.status, data: data }; });
          })
          .then(function (res) {
            if (res.ok && res.data && res.data.ok && Array.isArray(res.data.downloads)) {
              statusBox.className = "callout callout-ok";
              statusBox.textContent = "Verified $" + Number(res.data.amount_usdc).toFixed(2) + " USDC on " + res.data.network + ". Download link(s) expire in 24 hours:";
              var dlWrap = document.createElement("div");
              dlWrap.className = "usdc-downloads";
              res.data.downloads.forEach(function (dl) {
                var a = document.createElement("a");
                a.className = "btn btn-primary";
                a.href = dl.url;
                a.rel = "noopener";
                a.textContent = "Download " + dl.filename;
                dlWrap.appendChild(a);
              });
              statusBox.appendChild(dlWrap);
            } else {
              statusBox.className = "callout callout-risk";
              var msg = (res.data && res.data.error) ? res.data.error : "Payment could not be verified yet.";
              statusBox.textContent = msg + " If you already sent funds, email " + supportEmail + " with your txHash.";
            }
          })
          .catch(function () {
            statusBox.className = "callout callout-warn";
            statusBox.textContent = "Could not reach verification server. Please retry or email " + supportEmail + " with your txHash.";
          })
          .finally(function () {
            verifyBtn.disabled = false;
            verifyBtn.textContent = "Verify Payment & Unlock Download";
          });
      });

      mBody.insertAdjacentElement("afterend", wrap);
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
          showUsdcCheckout(key, item);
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

  // Cross-Venue Liquidation Stress & Failsafe Calculator
  function initLiquidationStress() {
    var entryEl = document.getElementById("ls-entry");
    if (!entryEl) return;
    var presets = {
      conservative: { notional: "100", equity: "200" },
      balanced: { notional: "160", equity: "200" },
      highrisk: { notional: "400", equity: "200" }
    };

    function update() {
      var entry = Math.max(0.0001, num("ls-entry", 2.55));
      var notional = Math.max(10, num("ls-notional", 100));
      var equity = Math.max(10, num("ls-equity", 200));
      var mmrPct = Math.max(0.1, Math.min(25, num("ls-mmr", 2.5)));
      var mmr = mmrPct / 100;

      var qty = notional / entry;
      var effLev = notional / equity;
      var shortLiq = (equity + qty * entry) / (qty * (1 + mmr));
      var longLiq = (qty * entry - equity) / (qty * (1 - mmr));
      var failsafePx = Math.min(entry * 1.85, shortLiq * 0.72);
      var pumpPct = (shortLiq / entry - 1) * 100;
      var safeMax = equity * 0.80;

      setText("ls-short-liq", "$" + shortLiq.toFixed(2), "metric-val " + (pumpPct >= 120 ? "pos" : (pumpPct >= 50 ? "warn" : "neg")));
      setText("ls-pump-pct", fmtSignedPct(pumpPct, 1), "metric-val " + (pumpPct >= 120 ? "pos" : (pumpPct >= 50 ? "warn" : "neg")));
      setText("ls-long-liq", longLiq > 0 ? "$" + longLiq.toFixed(2) : "None (< $0)", "metric-val " + (longLiq > 0 ? "warn" : "pos"));
      setText("ls-failsafe", "$" + failsafePx.toFixed(2));
      setText("ls-max-notional", fmtUsd(safeMax));

      var box = document.getElementById("ls-verdict");
      if (box) {
        if (effLev > 1.2) {
          box.className = "callout callout-risk";
          box.textContent = "HIGH LIQUIDATION RISK: " + effLev.toFixed(2) + "x single-venue leverage leaves only +" + pumpPct.toFixed(1) + "% room to short liquidation. Trim below " + fmtUsd(safeMax) + "/leg.";
        } else if (effLev > 0.8) {
          box.className = "callout callout-warn";
          box.textContent = "ELEVATED LEVERAGE: " + effLev.toFixed(2) + "x per venue exceeds the 0.80x target cap. Keep reduce-only stop armed at $" + failsafePx.toFixed(2) + ".";
        } else {
          box.className = "callout callout-ok";
          box.textContent = "WITHIN SAFETY BAND: " + effLev.toFixed(2) + "x per venue absorbs a +" + pumpPct.toFixed(1) + "% rally before liquidation. Place exchange failsafe stop at $" + failsafePx.toFixed(2) + ".";
        }
      }

      var tbody = document.getElementById("ls-table-body");
      if (tbody) {
        var shocks = [0, 30, 60, 85, 120, 160, 200];
        tbody.innerHTML = shocks.map(function (pct) {
          var px = entry * (1 + pct / 100);
          var sEq = equity + qty * (entry - px);
          var posVal = qty * px;
          var ratioPct = posVal > 0 ? (sEq / posVal) * 100 : 0;
          var action = "HOLD";
          var badgeCls = "badge badge-ok";
          if (px >= shortLiq || sEq <= 0) {
            action = "LIQUIDATION_BREACH";
            badgeCls = "badge badge-risk";
          } else if (px >= failsafePx) {
            action = "EXCHANGE_FAILSAFE_STOP";
            badgeCls = "badge badge-warn";
          } else if (pct >= 30) {
            action = "LOCAL_GUARD_EXIT";
            badgeCls = "badge badge-info";
          }
          return (
            "<tr>" +
            "<td data-label=\"Shock\">" + (pct === 0 ? "0%" : "+" + pct + "%") + "</td>" +
            "<td class=\"num\" data-label=\"Short Price\">$" + px.toFixed(2) + "</td>" +
            "<td class=\"num\" data-label=\"Margin Ratio\">" + ratioPct.toFixed(1) + "%</td>" +
            "<td class=\"num\" data-label=\"Short Equity\">" + fmtUsd(sEq) + "</td>" +
            "<td data-label=\"Guard Action\"><span class=\"" + badgeCls + "\">" + action + "</span></td>" +
            "</tr>"
          );
        }).join("");
      }
    }

    document.querySelectorAll("[data-ls-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var p = presets[btn.getAttribute("data-ls-preset")];
        if (!p) return;
        document.getElementById("ls-notional").value = p.notional;
        document.getElementById("ls-equity").value = p.equity;
        update();
      });
    });
    ["ls-entry", "ls-notional", "ls-equity", "ls-mmr"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", update);
    });
    update();
  }

  // Pendle Boros 4-Leg Fixed-Rate Funding Arb Calculator
  function initBorosFixedRate() {
    var capEl = document.getElementById("br-capital");
    if (!capEl) return;
    var presets = {
      "hl-binance": { longApr: "14.5", shortApr: "5.5", days: "30", fees: "32", util: "75" },
      "high-spread": { longApr: "28.0", shortApr: "6.0", days: "14", fees: "36", util: "75" },
      "fee-trap": { longApr: "6.2", shortApr: "5.0", days: "7", fees: "40", util: "75" }
    };

    function update() {
      var totalCap = Math.max(200, num("br-capital", 20000));
      var longApr = num("br-long-apr", 14.5);
      var shortApr = num("br-short-apr", 5.5);
      var days = Math.max(1, num("br-days", 30));
      var feeBps = Math.max(0, num("br-fees", 32));
      var utilPct = Math.max(10, Math.min(100, num("br-util", 75)));

      var effNotional = totalCap * (utilPct / 100);
      var spreadApr = longApr - shortApr;
      var grossUsd = effNotional * (spreadApr / 100) * (days / 365);
      var feeUsd = effNotional * (feeBps / 10000);
      var netUsd = grossUsd - feeUsd;
      var netApr = (netUsd / totalCap) * (365 / days) * 100;
      var dailyGross = effNotional * (spreadApr / 100) / 365;
      var beDays = dailyGross > 0 ? (feeUsd / dailyGross) : Infinity;

      setText("br-spread-apr", fmtSignedPct(spreadApr, 2), "metric-val " + (spreadApr >= 0 ? "pos" : "neg"));
      setText("br-net-apr", fmtSignedPct(netApr, 2), "metric-val " + (netApr >= 0 ? "pos" : "neg"));
      setText("br-be-days", Number.isFinite(beDays) ? beDays.toFixed(1) + " days" : "Never");
      setText("br-gross", fmtSignedUsd(grossUsd), "metric-val " + (grossUsd >= 0 ? "pos" : "neg"));
      setText("br-fee-usd", fmtUsd(feeUsd));
      setText("br-net-usd", fmtSignedUsd(netUsd), "metric-val " + (netUsd >= 0 ? "pos" : "neg"));

      var box = document.getElementById("br-verdict");
      if (box) {
        if (spreadApr <= 0) {
          box.className = "callout callout-risk";
          box.textContent = "INVERTED SPREAD: The long leg pays less fixed APR than the short leg before deducting " + fmtUsd(feeUsd) + " in 4-leg fees.";
        } else if (netUsd <= 0) {
          box.className = "callout callout-risk";
          box.textContent = "FEE DRAG TRAP: 4-leg fees of " + fmtUsd(feeUsd) + " exceed gross fixed carry over " + days + " days (breakeven: " + beDays.toFixed(1) + " days).";
        } else {
          box.className = "callout callout-ok";
          box.textContent = "NET POSITIVE FIXED SPREAD: Clears " + fmtUsd(feeUsd) + " fees in " + beDays.toFixed(1) + " days and earns " + fmtSignedUsd(netUsd) + " net at " + days + "d maturity.";
        }
      }

      var chart = document.getElementById("br-chart");
      if (chart) {
        var horizons = [7, 14, 30, 60, 90];
        var vals = horizons.map(function (d) { return effNotional * (spreadApr / 100) * (d / 365) - feeUsd; });
        var maxAbs = Math.max(10, Math.max.apply(null, vals.map(Math.abs)));
        chart.innerHTML = horizons.map(function (d, i) {
          var v = vals[i];
          var h = Math.max(3, Math.round((Math.abs(v) / maxAbs) * 52));
          var valTxt = fmtSignedUsd(v);
          var posHalf = v >= 0
            ? '<span class="dbar-val pos">' + valTxt + '</span><div class="dbar-bar pos" style="height:' + h + 'px"></div>'
            : '';
          var negHalf = v < 0
            ? '<div class="dbar-bar neg" style="height:' + h + 'px"></div><span class="dbar-val neg">' + valTxt + '</span>'
            : '';
          return (
            '<div class="dbar-col">' +
            '<div class="dbar-track">' +
            '<div class="dbar-half-pos">' + posHalf + '</div>' +
            '<div class="dbar-zero"></div>' +
            '<div class="dbar-half-neg">' + negHalf + '</div>' +
            '</div>' +
            '<span class="dbar-lbl">' + d + 'd</span>' +
            '</div>'
          );
        }).join("");
      }
    }

    document.querySelectorAll("[data-br-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var p = presets[btn.getAttribute("data-br-preset")];
        if (!p) return;
        document.getElementById("br-long-apr").value = p.longApr;
        document.getElementById("br-short-apr").value = p.shortApr;
        document.getElementById("br-days").value = p.days;
        document.getElementById("br-fees").value = p.fees;
        document.getElementById("br-util").value = p.util;
        update();
      });
    });
    ["br-capital", "br-long-apr", "br-short-apr", "br-days", "br-fees", "br-util"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", update);
    });
    update();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initQuickCarry();
    initFundingCarry();
    initPerpCfd();
    initDualCurrency();
    initBasisSizer();
    initLiquidationStress();
    initBorosFixedRate();
    initMonetization();
  });
})();
