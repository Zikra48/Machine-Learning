"""Trains scikit-learn on the same rows and settings as our JavaScript. Writes data/reference.json.
Run:  node tests/study.js   (writes the split)   then   python3 reference.py"""
import json, numpy as np, pandas as pd, sklearn
from sklearn.linear_model import Ridge, LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.metrics import roc_auc_score, average_precision_score

d = pd.read_csv("data/student-por.csv", sep=";")
split = json.load(open("tests/split.json"))["split"]
tr, va = d.iloc[split["tr"]], d.iloc[split["va"]]
cols = [c for c in d.columns if c not in ("G1", "G2", "G3")]
parts_tr, parts_va = [], []
for c in cols:                                  # same column order as the JavaScript
    if pd.api.types.is_numeric_dtype(d[c]):
        t = StandardScaler().fit(tr[[c]].to_numpy()); f = t.transform
    else:
        t = OneHotEncoder(drop="if_binary", handle_unknown="ignore", sparse_output=False).fit(tr[[c]].to_numpy()); f = t.transform
    parts_tr.append(f(tr[[c]].to_numpy())); parts_va.append(f(va[[c]].to_numpy()))
X, V = np.hstack(parts_tr), np.hstack(parts_va)
y, yv = (tr.G3 < 10).astype(int).to_numpy(), (va.G3 < 10).astype(int).to_numpy()
ridge = Ridge(alpha=1).fit(X, tr.G3)
logit = LogisticRegression(C=.1, tol=1e-10, max_iter=10000).fit(X, y)
svm = SVC(C=.1, kernel="linear", tol=1e-6).fit(X, y)
models = {"logit": logit.predict_proba(V)[:, 1], "knn": KNeighborsClassifier(15, algorithm="brute").fit(X, y).predict_proba(V)[:, 1],
          "nb": (lambda p: p[:, 1] - p[:, 0])(GaussianNB(var_smoothing=1e-2).fit(X, y).predict_joint_log_proba(V)), "svm": svm.decision_function(V),
          "tree": DecisionTreeClassifier(max_depth=3, min_samples_leaf=5, random_state=0).fit(X, y).predict_proba(V)[:, 1],
          "forest": RandomForestClassifier(300, max_depth=8, random_state=0).fit(X, y).predict_proba(V)[:, 1]}
out = dict(sklearn=sklearn.__version__, n_train=len(y), n_val=len(yv), split={k: split[k] for k in ("tr", "va")}, ridge_b0=float(ridge.intercept_), ridge=ridge.coef_.tolist(),
           logit=[float(logit.intercept_[0]), *logit.coef_[0].tolist()], svm_b=float(svm.intercept_[0]),
           auc={k: float(roc_auc_score(yv, s)) for k, s in models.items()}, ap={k: float(average_precision_score(yv, s)) for k, s in models.items()},
           pca=PCA().fit(X).explained_variance_[:3].tolist(), kmeans=float(KMeans(3, init=X[:3], n_init=1, max_iter=300, tol=0, algorithm="lloyd").fit(X).inertia_))
json.dump(out, open("data/reference.json", "w")); print({k: out[k] for k in ("sklearn", "auc", "ap", "pca", "kmeans")})
