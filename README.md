# MATH 461: Machines learn by being wrong

An interactive website for MATH 461, Fundamentals of Machine Learning (BS Mathematics VII, Fall 2026), by Zikra Haroon, CASPAM, Bahauddin Zakariya University.

**To use it, open `index.html`.** It works offline: no server, account or installation. To publish it, upload that one file to GitHub Pages.

## What is in it
- **19 experiments:** a bead scene, then a laboratory with live figures, derivations, a worked example, a what-if question, evaluation, limits, practice and a quiz. 40 figures in all: 30 flat and 10 in three dimensions that turn and zoom.
- **Six tools:** spam checker, house price estimator, customer segments, digit studio, early warning for students, and a model workbench.
- **Project:** 649 real student records, seven models, a line you drag to decide who gets help, and a sealed test set.
- **Comparisons:** house prices, spam, digits and students, each with the same folds for every model.
- **Five real datasets**, 77 practice questions and 19 Python programs with their output.

Every section of the competition guide is in the **Menu** button.

`tests.html` is a separate page. It runs 44 automatic tests and compares our code with scikit-learn.

## Files
| File | Purpose |
|---|---|
| `index.html` | The finished website |
| `tests.html` | Tests and the scikit-learn comparison |
| `src/ml.js` | Every learning algorithm, written by hand |
| `src/study.js` | The held-out study used by the project |
| `src/beads.js` | The WebGL bead scenes, their shapes and colours |
| `src/plot.js`, `src/figure.js` | Drawing tools, figure controls, gallery posters |
| `src/labs1.js`, `src/labs2.js` | The 40 figures |
| `src/content.js`, `src/python.js` | The text of the experiments, the Python programs |
| `src/tools.js`, `src/bench.js` | The tools, and the comparison workbench |
| `src/pages.js` | Topics, laboratories, practice, data, applications, about, menu |
| `src/project.js`, `src/app.js` | Project, home, experiments and navigation |
| `src/me.js` | Roll number |
| `data/` | The five datasets, the stored Python output and the scikit-learn values |
| `reference.py` | Trains scikit-learn on the same rows |

## Change something
1. Install Node.js, then run `npm install` in this folder.
2. Edit a file in `src/`. The roll number is in `src/me.js`.
3. Run `node build.mjs`. It writes a new `index.html` and `tests.html`.

To repeat the scikit-learn comparison: `node tests/study.js`, then `python3 reference.py`, then `node build.mjs`. This needs Python with pandas and scikit-learn.

To run the Python programs again and store what they print: `node tests/python.js`. To print the comparisons without a browser: `node tests/bench.js`.

The source is formatted with [Prettier](https://prettier.io); the settings are in `.prettierrc`. Start reading with `src/ml.js` (the algorithms) and `src/app.js` (navigation).

Always change the files in `src/` and build, not `index.html` itself: the next build would overwrite it.

## Method
- Rows are split 60/20/20 with the same share at risk in each part (seed 461). Preprocessing is learned from training rows only. Settings and thresholds are chosen on validation rows. The test rows are scored once, after a button is pressed.
- Models are ranked by average precision, because only 15.4% of the students are at risk.
- Random numbers are seeded, so results repeat.

## Known limits
- The student data are from two Portuguese schools. The model says nothing about students elsewhere.
- Only about 20 validation and 20 test students are at risk, so scores are uncertain: one student moves recall by five percentage points.
- The face detector was trained on cartoons drawn by code, at one size. It is a demonstration.
- The bead scenes need WebGL, which every current browser has. Without it the text and figures still work.

## AI use
This site was developed with AI assistance. Claude (Anthropic) wrote most of the code and drafted most of the text from the author's instructions.

**The author's own contribution**
- Chose the project, the visual direction and the reference for it, and set what each version had to achieve.
- Reviewed every version. Rejected the first design as too plain, and decided what to remove and what to add.
- Checked the site against the competition guide and had the missing sections, tools and datasets added.
- Publishes and maintains the website and its repository.

**How the result was checked**
- 44 automatic tests cover the worked examples of the course, gradients against finite differences, solver conditions and edge cases. Open `tests.html` to repeat them.
- The algorithms were compared with scikit-learn on the same rows. Exact methods agree to four decimals; methods with random draws are close but not equal.
- All 19 Python examples were run, and the output shown on the site is what they printed.

Everything on the site is a teaching version, not a production system.

## Data
All from the UCI Machine Learning Repository, CC BY 4.0.

| File | Source | Changes |
|---|---|---|
| `student-por.csv` | Cortez and Silva (2008), Student Performance, doi 10.24432/C5TG7T | none |
| `spam.txt` | Almeida and Gómez Hidalgo (2011), SMS Spam Collection | repeated messages removed; word lists only, so no message or phone number can be read (`data/prepare-spam.mjs`) |
| `houses.csv` | Yeh (2018), Real Estate Valuation, doi 10.24432/C5J30W | columns renamed |
| `customers.csv` | Cardoso (2014), Wholesale Customers | codes replaced by names |
| `digits.txt` | Alpaydin and Kaynak (1998), Optical Recognition of Handwritten Digits, doi 10.24432/C50P49 | the 1,797 test digits, one character per ink level |

The files came from public copies, not from UCI directly. Row counts, class counts and averages were checked against the figures UCI publishes.

## Credits
- Course order and notation follow the MATH 461 Machine Learning Studio prototype by Prof. Dr. Imran Javaid.
- Libraries: KaTeX (MIT) and Papa Parse (MIT). Fonts: Mona Sans and STIX Two Text (SIL OFL).
- The visual approach was inspired by the gallery at motionin.design. No code, images or text were taken from it.
- Thanks to Prof. Dr. Imran Javaid, and to the people who collected and shared the data.

## Main references
Each experiment also ends with its own reading.
- G. James, D. Witten, T. Hastie, R. Tibshirani, *An Introduction to Statistical Learning*.
- T. Hastie, R. Tibshirani, J. Friedman, *The Elements of Statistical Learning*.
- C. Bishop, *Pattern Recognition and Machine Learning*.
- S. Boyd, L. Vandenberghe, *Convex Optimization*.
- The scikit-learn user guide.
