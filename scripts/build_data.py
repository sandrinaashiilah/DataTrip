"""Replikasi pembersihan notebook FP_ADS_Final_7 lalu ekspor data ringkas untuk website."""
import json, re, sys
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

SRC = sys.argv[1]
OUT = sys.argv[2]
rd = lambda n: pd.read_excel(f"{SRC}/{n}.xlsx")

city, cont, country, item = rd("City"), rd("Continent"), rd("Country"), rd("Item")
mode, user, region, trx, typ = rd("Mode"), rd("User"), rd("Region"), rd("Transaction"), rd("Type")

trx = trx.rename(columns={"VisitMode": "VisitModeId"})
user = user.rename(columns={"ContenentId": "ContinentId"})
cont = cont.rename(columns={"ContenentId": "ContinentId", "Contenent": "Continent"})
region = region.rename(columns={"ContentId": "ContinentId"})

# --- rapikan teks (versi ringkas fungsi notebook) ---
SINGKATAN = {"HCMC", "DKI"}; KATA_BIASA = {"AND", "OF", "THE"}
KATA_SAMBUNG = {"and","of","the","at","on","in","upon","de","del","la","le","les","du","des",
                "do","da","dos","das","es","di","van","von","der","den"}
def rapikan_kata(k):
    h = "".join(c for c in k if c.isalpha())
    if not h: return k
    if h.isupper() and (len(h) <= 3 or h in SINGKATAN) and h not in KATA_BIASA: return k
    if h.islower() or h.isupper():
        k = k.lower(); i = next(j for j, c in enumerate(k) if c.isalpha())
        return k[:i] + k[i].upper() + k[i+1:]
    return k
def rapikan(t):
    if pd.isna(t): return t
    t = re.sub(r"\s+", " ", str(t)).strip()
    if re.search("Ã|Â|â€", t):
        try: t = t.encode("cp1252").decode("utf-8")
        except Exception: pass
    out = []
    for i, b in enumerate(re.split(r"([\s\-/]+)", t)):
        b = rapikan_kata(b)
        if i > 0 and b.lower() in KATA_SAMBUNG: b = b.lower()
        out.append(b)
    return "".join(out)
for d, cols in [(city, ["CityName"]), (cont, ["Continent"]), (country, ["Country"]),
                (item, ["Attraction"]), (mode, ["VisitMode"]), (region, ["Region"]), (typ, ["AttractionType"])]:
    for c in cols:
        d[c] = d[c].map(rapikan)

for d, c in [(cont, "Continent"), (region, "Region"), (country, "Country"), (mode, "VisitMode"), (city, "CityName")]:
    d.loc[d[c].isin(["-", ""]) | d[c].isna(), c] = "Unknown"
country.loc[country["Country"].isin(["Asia", "Europe", "Africa", "America"]), "Country"] = "Unknown"
country["Country"] = country["Country"].replace({"Cayman Island": "Cayman Islands", "Grand Cayman": "Cayman Islands"})

# Koreksi Georgia -> United States
id_geo = country.loc[country["Country"] == "Georgia", "CountryId"].iloc[0]
id_us = country.loc[country["Country"] == "United States", "CountryId"].iloc[0]
reg_us = country.loc[country["CountryId"] == id_us, "RegionId"].iloc[0]
ben_us = region.loc[region["RegionId"] == reg_us, "ContinentId"].iloc[0]
nama_kota = user["CityId"].map(city.set_index("CityId")["CityName"])
m = (user["CountryId"] == id_geo) & ~nama_kota.isin(["Tbilisi", "Batumi", "Kutaisi", "Rustavi"])
user.loc[m, ["CountryId", "RegionId", "ContinentId"]] = [id_us, reg_us, ben_us]

df = (trx.merge(item, on="AttractionId", how="left").merge(typ, on="AttractionTypeId", how="left")
         .merge(mode, on="VisitModeId", how="left").merge(user, on="UserId", how="left")
         .merge(cont, on="ContinentId", how="left")
         .merge(region[["RegionId", "Region"]], on="RegionId", how="left")
         .merge(country[["CountryId", "Country"]], on="CountryId", how="left"))
assert len(df) == len(trx)
df["Destination"] = df["AttractionCityId"].map({1: "Bali", 2: "Malang", 3: "Yogyakarta"})
kunci = ["UserId", "VisitYear", "VisitMonth", "VisitModeId", "AttractionId", "Rating"]
df = df.sort_values("TransactionId")
df["IsDuplicate"] = df.duplicated(subset=kunci, keep="first")

df["Origin"] = np.where(df["Country"] == "Indonesia", "Domestik",
               np.where(df["Country"] == "Unknown", "Tidak diketahui", "Mancanegara"))
def musim(b):
    return "Akhir Tahun" if b in (12, 1) else ("Libur Pertengahan Tahun" if b in (6, 7, 8) else "Reguler")
df["Season"] = df["VisitMonth"].apply(musim)
df["Satisfied"] = (df["Rating"] >= 4).astype(int)
kat = {"Beaches":"Alam","Nature & Wildlife Areas":"Alam","Waterfalls":"Alam","National Parks":"Alam",
       "Volcanos":"Alam","Caverns & Caves":"Alam","Religious Sites":"Budaya & Sejarah",
       "Ancient Ruins":"Budaya & Sejarah","Historic Sites":"Budaya & Sejarah","History Museums":"Budaya & Sejarah",
       "Speciality Museums":"Budaya & Sejarah","Ballets":"Budaya & Sejarah",
       "Points of Interest & Landmarks":"Kota & Rekreasi","Water Parks":"Kota & Rekreasi","Spas":"Kota & Rekreasi",
       "Neighborhoods":"Kota & Rekreasi","Flea & Street Markets":"Kota & Rekreasi"}
df["AttractionCategory"] = df["AttractionType"].map(kat)
for a, k in {"Tegalalang Rice Terrace": "Alam", "Water Castle (Tamansari)": "Budaya & Sejarah"}.items():
    df.loc[df["Attraction"] == a, "AttractionCategory"] = k
assert df["AttractionCategory"].notna().all()

# --- verifikasi angka notebook ---
print("n", len(df), "users", df.UserId.nunique(), "mean", round(df.Rating.mean(), 4))
print(df.Destination.value_counts().to_dict())
print(df.Origin.value_counts().to_dict())
print((df.groupby("Destination").Satisfied.mean() * 100).round(2).to_dict())

# --- K-Means (bagian 13) ---
ro = df.groupby("Attraction").agg(Dest=("Destination", "first"), N=("Rating", "size"),
                                  Puas=("Satisfied", "mean"), Dom=("Origin", lambda s: (s == "Domestik").mean()))
ro[["Puas", "Dom"]] *= 100
Z = StandardScaler().fit_transform(pd.DataFrame({"a": np.log10(ro.N), "b": ro.Puas, "c": ro.Dom}))
km = KMeans(n_clusters=5, n_init=50, random_state=42).fit(Z)
ro["K"] = km.labels_
rata = df.Satisfied.mean() * 100
prof = ro.groupby("K").agg(med=("N", "median"), puas=("Puas", "mean"), dom=("Dom", "mean"), n=("N", "size"))
def nama(b):
    r = "Ramai" if b.med >= 1000 else ("Menengah" if b.med >= 200 else "Sepi")
    p = "sangat memuaskan" if b.puas >= 85 else ("memuaskan" if b.puas >= rata else "kurang memuaskan")
    return f"{r} & {p}" + (", dominan domestik" if b.dom >= 40 else "")
prof["nama"] = prof.apply(nama, axis=1)
prof = prof.sort_values("med", ascending=False)
print(prof)
ro["Klaster"] = ro.K.map(prof["nama"])

# --- evaluasi rekomendasi (bagian 14) ---
def skor(data, s, md, k, m=20):
    pg = data.Satisfied.mean(); sub = data[data.AttractionCategory == k]
    t = sub.groupby("Attraction").agg(n=("Satisfied", "size"), p=("Satisfied", "mean"))
    t["po"] = (t.n * t.p + m * pg) / (t.n + m)
    se = sub[(sub.Season == s) & (sub.VisitMode == md)].groupby("Attraction").Satisfied.agg(["size", "mean"])
    t["ns"] = se["size"].reindex(t.index).fillna(0); t["ps"] = se["mean"].reindex(t.index).fillna(0)
    t["sk"] = (t.ns * t.ps + m * t.po) / (t.ns + m)
    return t.sort_values("sk", ascending=False)
latih, uji = df[df.VisitYear <= 2017], df[df.VisitYear.between(2018, 2019)]
rows = []
for (s, md, k), g in uji.groupby(["Season", "VisitMode", "AttractionCategory"]):
    if len(g) < 20: continue
    rek = skor(latih, s, md, k).index[:3]
    pop = latih.loc[latih.AttractionCategory == k, "Attraction"].value_counts().index[:3]
    a, b = g[g.Attraction.isin(rek)], g[g.Attraction.isin(pop)]
    rows.append(dict(n=len(g), pr=a.Satisfied.mean() * 100, nr=len(a), pp=b.Satisfied.mean() * 100,
                     np_=len(b), pa=g.Satisfied.mean() * 100))
ev = pd.DataFrame(rows)
wb = lambda c, w: (ev[c] * ev[w]).sum() / ev[w].sum()
evaluasi = {"semua": round(wb("pa", "n"), 1), "populer": round(wb("pp", "np_"), 1),
            "rekom": round(wb("pr", "nr"), 1), "menang": int((ev.pr > ev.pp).sum()), "kombinasi": len(ev),
            "n_rekom": int(ev.nr.sum()), "n_uji": int(ev.n.sum())}
print(evaluasi)

# --- ekspor ---
MODES = ["Couples", "Family", "Friends", "Solo", "Business"]
ORIG = ["Domestik", "Mancanegara", "Tidak diketahui"]
attrs = (ro.join(df.groupby("Attraction").agg(type=("AttractionType", "first"), cat=("AttractionCategory", "first"),
                                              avg=("Rating", "mean")))
           .sort_values(["Dest", "N"], ascending=[True, False]))
A = list(attrs.index); aidx = {a: i for i, a in enumerate(A)}
attr_out = [{"name": a, "dest": r.Dest, "type": r["type"], "cat": r["cat"], "cluster": r.Klaster} for a, r in attrs.iterrows()]

df["ai"] = df.Attraction.map(aidx); df["mi"] = df.VisitMode.map(MODES.index); df["oi"] = df.Origin.map(ORIG.index)
cube = (df.groupby(["ai", "VisitYear", "VisitMonth", "mi", "oi", "Rating", "IsDuplicate"]).size().reset_index(name="c"))
cube_out = cube[["ai", "VisitYear", "VisitMonth", "mi", "oi", "Rating", "IsDuplicate", "c"]].astype(int).values.tolist()

top_c = df[df.Country != "Unknown"].Country.value_counts().index[:14].tolist()
df["ci"] = df.Country.map(lambda c: top_c.index(c) if c in top_c else len(top_c))
cc = df.groupby(["ai", "VisitYear", "ci", "mi", "IsDuplicate"]).agg(c=("Rating", "size"), s=("Satisfied", "sum")).reset_index()
cc_out = cc[["ai", "VisitYear", "ci", "mi", "IsDuplicate", "c", "s"]].astype(int).values.tolist()

meta = {"users": int(df.UserId.nunique()), "users_nodup": int(df[~df.IsDuplicate].UserId.nunique()),
        "dup": int(df.IsDuplicate.sum()), "evaluasi": evaluasi,
        "clusters": [{"name": r.nama, "n": int(r.n), "puas": round(r.puas, 1), "dom": round(r.dom, 1),
                      "med": float(r.med)} for _, r in prof.iterrows()]}
data = {"meta": meta, "modes": MODES, "origins": ORIG, "countries": top_c + ["Negara lain"],
        "attrs": attr_out, "cube": cube_out, "cc": cc_out}
with open(OUT, "w") as f:
    f.write("window.WISATA_DATA=" + json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ";\n")
print("cube rows", len(cube_out), "cc rows", len(cc_out))
