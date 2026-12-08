import sys, os
import pandas as pd, numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

OUT = sys.argv[1]          # outputs dir
DST = sys.argv[2]          # image dest dir
plt.rcParams["font.family"] = ["Microsoft JhengHei"]
plt.rcParams["axes.unicode_minus"] = False
plt.rcParams["font.size"] = 12
GREEN, RED, PURPLE, BLUE, ORANGE, GREY = "#2e9e5b", "#d64545", "#7b5cc4", "#3b6fd6", "#e8892b", "#888888"

def save(fig, name):
    fig.tight_layout()
    fig.savefig(os.path.join(DST, name), dpi=200)
    plt.close(fig)

A = pd.read_csv(os.path.join(OUT, "sweep_A_冷水基準.csv"), encoding="utf-8-sig")
B = pd.read_csv(os.path.join(OUT, "sweep_B_溫水基準.csv"), encoding="utf-8-sig")

# c1: net saving A vs B
fig, ax = plt.subplots(figsize=(8, 4.2))
ax.axhline(0, color="black", lw=1)
ax.fill_between(B.T_ret, 0, B.saving_kW, where=B.saving_kW > 0, color=ORANGE, alpha=.18, label="情境 B 具節能效益之區間")
ax.plot(A.T_ret, A.saving_kW, color=BLUE, lw=2.5, label="情境 A（冷水基準）")
ax.plot(B.T_ret, B.saving_kW, color=ORANGE, lw=2.5, label="情境 B（溫水基準，供水 40 °C）")
i = B.saving_kW.idxmax()
ax.annotate(f"最佳點：{B.T_ret[i]:.0f} °C\n淨節電量 {B.saving_kW[i]:.0f} kW", (B.T_ret[i], B.saving_kW[i]),
            xytext=(57, 45), arrowprops=dict(arrowstyle="->"), fontsize=11)
ax.text(41, -225, "數值小於 0：耗電量高於基準系統", color=GREY, fontsize=11)
ax.set_xlabel("液冷回水溫度（°C）"); ax.set_ylabel("年平均淨節電量（kW）")
ax.set_ylim(-260, 120); ax.grid(alpha=.3); ax.legend(loc="upper left", fontsize=10)
save(fig, "c1_net_saving.png")

# c2: B decomposition
fig, ax = plt.subplots(figsize=(8, 4.2))
ax.axhline(0, color="black", lw=1)
ax.plot(B.T_ret, B.chiller_saved_kW, color=GREEN, lw=2.5, label="效益：電動冰機節電量")
ax.plot(B.T_ret, -B.dP_IT_kW, color=RED, lw=2.5, label="代價一：晶片升溫增加之耗電")
ax.plot(B.T_ret, -B.dP_aux_kW, color=PURPLE, lw=2.5, label="代價二：輔助設備增加之耗電")
ax.plot(B.T_ret, B.saving_kW, color="black", lw=3, label="淨節電量")
ax.axvline(52, color=GREY, ls="--", lw=1)
ax.text(52.3, 230, "52 °C：吸附式\n冰機開始運轉", fontsize=10, color=GREY)
ax.set_xlabel("液冷回水溫度（°C）"); ax.set_ylabel("電力（kW）")
ax.grid(alpha=.3); ax.legend(loc="lower left", fontsize=10)
save(fig, "c2_breakdown.png")

# c3: monthly
W = pd.read_csv(os.path.join(OUT, "weather_8760.csv"), encoding="utf-8-sig", index_col=0, parse_dates=True)
wb = W.T_wb.groupby(W.index.month).mean().values
use = [100, 100, 100, 97, 45, 3, 6, 16, 30, 87, 100, 100]
fig, ax = plt.subplots(figsize=(8, 3.8))
m = np.arange(1, 13)
ax.bar(m, use, color=GREEN, alpha=.75, label="吸附式冰機啟用天數比例")
ax.set_ylabel("啟用比例（%）"); ax.set_ylim(0, 115)
ax.set_xticks(m); ax.set_xticklabels([f"{k}月" for k in m])
for k, u in zip(m, use):
    ax.text(k, u + 2, f"{u}", ha="center", fontsize=9)
ax2 = ax.twinx()
ax2.plot(m, wb, color=RED, marker="o", lw=2, label="月平均濕球溫度")
ax2.set_ylabel("濕球溫度（°C）", color=RED); ax2.set_ylim(10, 30)
h1, l1 = ax.get_legend_handles_labels(); h2, l2 = ax2.get_legend_handles_labels()
ax.legend(h1 + h2, l1 + l2, loc="upper center", fontsize=10, ncol=2, bbox_to_anchor=(.5, -.12))
save(fig, "c3_monthly.png")

# c4: money
cf = pd.read_csv(os.path.join(OUT, "cashflow_B_best.csv"), encoding="utf-8-sig")
cum = np.concatenate([[-33.04], -33.04 + np.cumsum(cf.net.values) / 1e6])
fig, axs = plt.subplots(1, 2, figsize=(9, 3.8), gridspec_kw={"width_ratios": [1.5, 1]})
ax = axs[0]
ax.bar(range(16), cum, color=[RED if c < 0 else GREEN for c in cum])
ax.axhline(0, color="black", lw=1)
ax.set_xlabel("第幾年"); ax.set_ylabel("累積現金流量，未折現（百萬元）"); ax.set_xticks(range(0,16,3))
ax.set_title("(a) 情境 B 最佳方案之累積現金流量", fontsize=11)
ax.text(15, cum[-1] - 3, f"{cum[-1]:.1f}", ha="center", fontsize=10)
ax.grid(alpha=.3, axis="y")
ax = axs[1]
ax.bar([0, 1], [25600, 3331], color=[GREY, GREEN], width=.55)
ax.set_xticks([0, 1]); ax.set_xticklabels(["現行估計\n安裝後單價", "損益兩平\n單價"])
for x, v in zip([0, 1], [25600, 3331]):
    ax.text(x, v + 500, f"{v:,}", ha="center", fontsize=11)
ax.set_ylabel("元／每 kW 冷量"); ax.set_ylim(0, 29000)
ax.set_title("(b) 設備單價比較", fontsize=11)
save(fig, "c4_money.png")

# c5: k_leak
kl = [0.05, 0.10, 0.15, 0.25, 0.35, 0.50]
sa = [55, -20, -30, -50, -71, -101]
sb = [106, 70, 61, 44, 26, 0]
fig, ax = plt.subplots(figsize=(8, 3.6))
x = np.arange(len(kl)); w = .38
ax.bar(x - w/2, sa, w, color=BLUE, label="情境 A（冷水基準）")
ax.bar(x + w/2, sb, w, color=ORANGE, label="情境 B（溫水基準）")
ax.axhline(0, color="black", lw=1)
ax.set_xticks(x); ax.set_xticklabels([f"{k:.2f}" for k in kl])
ax.set_xlabel("k_leak：冷卻液每升高 1 °C 之 IT 耗電增加比例（%）")
ax.set_ylabel("最大淨節電量（kW）")
for xi, v in zip(x - w/2, sa): ax.text(xi, v + (4 if v >= 0 else -12), str(v), ha="center", fontsize=9)
for xi, v in zip(x + w/2, sb): ax.text(xi, v + 4, str(v), ha="center", fontsize=9)
ax.axvspan(1.5, 2.5, color=GREY, alpha=.12); ax.text(2, 112, "基準值", ha="center", fontsize=10, color=GREY)
ax.set_ylim(-120, 125); ax.legend(fontsize=10, loc="lower left"); ax.grid(alpha=.3, axis="y")
save(fig, "c5_kleak.png")

# c6: tornado
rows = [("設備單價（€220 ～ €1,018/kW）", -14.1, -61.4), ("k_leak（0.05 ～ 0.50 %/K）", -17.1, -36.7),
        ("最低驅動溫度（45 ～ 55 °C）", -22.5, -36.7), ("安裝係數（1.3 ～ 2.0）", -23.5, -33.6),
        ("電價（5.5 ～ 3.5 元/度）", -25.3, -29.4), ("吸附機效率（0.70 ～ 0.50）", -26.9, -29.6),
        ("使用年限（20 ～ 10 年）", -26.7, -29.1), ("折現率（4 ～ 10 %）", -26.6, -28.7),
        ("碳價（300 ～ 0 元/噸）", -27.5, -27.8)]
base = -27.8
fig, ax = plt.subplots(figsize=(8, 4.2))
for k, (name, good, bad) in enumerate(rows[::-1]):
    ax.barh(k, good - base, left=base, color=GREEN)
    ax.barh(k, bad - base, left=base, color=RED)
ax.set_yticks(range(len(rows))); ax.set_yticklabels([r[0] for r in rows[::-1]], fontsize=10)
ax.axvline(base, color="black", lw=1.5); ax.axvline(0, color=GREY, ls="--")
ax.text(0.5, len(rows) - 1, "損益兩平", color=GREY, fontsize=10)
ax.set_xlabel("15 年淨現值 NPV（百萬元）　綠色：樂觀值；紅色：悲觀值")
ax.set_xlim(-65, 5); ax.grid(alpha=.3, axis="x")
save(fig, "c6_tornado.png")

# c7: extension
labels = ["吸附式\n氣冷 1.8 MW", "吸收式\n氣冷 1.8 MW", "吸附式\n氣冷 3.5 MW", "吸收式\n氣冷 3.5 MW",
          "吸收式・氣冷 3.5 MW\n單價 1 萬元/kW"]
npv = [-27.8, -39.9, -22.4, -20.1, 25.3]
fig, ax = plt.subplots(figsize=(8, 3.8))
ax.bar(range(5), npv, color=[RED if v < 0 else GREEN for v in npv], width=.6)
ax.axhline(0, color="black", lw=1)
for i, v in enumerate(npv): ax.text(i, v + (1.5 if v > 0 else -4), f"{v:+.1f}", ha="center", fontsize=10)
ax.set_xticks(range(5)); ax.set_xticklabels(labels, fontsize=9.5)
ax.set_ylabel("15 年 NPV（百萬元）"); ax.set_ylim(-48, 34); ax.grid(alpha=.3, axis="y")
save(fig, "c7_extension.png")
print("done")
