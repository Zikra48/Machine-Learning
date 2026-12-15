# MATH 461: Machines learn by being wrong

An interactive website for MATH 461, Fundamentals of Machine Learning (BS Mathematics VII, Fall 2026), by Zikra Haroon, roll number [ROLL NO.].

**To use it, open `index.html`.** It works offline: no server, account or installation. To publish it, upload that one file to GitHub Pages.

## What is in it
- **Home:** 9,000 beads fly between six shapes as you scroll. Move the cursor to push them, click to scatter them.
- **19 experiments:** a bead scene, then a laboratory with live figures (34 in all), derivations, practice and a quiz.
- **Project:** 649 real student records, seven models, a line you drag to decide who gets help, and a sealed test set.

`tests.html` is a separate page for you and the examiner. It runs 40 automatic tests and compares our code with scikit-learn.

## Files
| File | Purpose |
|---|---|
| `index.html` | The finished website |
| `tests.html` | Tests and the scikit-learn comparison |
| `src/ml.js` | Every learning algorithm, written by hand |
| `src/study.js` | The held-out study used by the project |
| `src/beads.js` | The WebGL bead scenes, their shapes and colours |
| `src/plot.js`, `src/figure.js` | Drawing tools, figure controls, gallery posters |
| `src/labs1.js`, `src/labs2.js` | The 34 figures |
| `src/content.js` | The text of the experiments |
| `src/project.js`, `src/app.js` | Project, home and navigation |
| `reference.py` | Trains scikit-learn on the same rows |

## Change something
1. Install Node.js, then run `npm install` in this folder.
2. Edit a file in `src/`. Your roll number is in `src/app.js`; search for `[ROLL NO.]`.
3. Run `node build.mjs`. It writes a new `index.html` and `tests.html`.

To repeat the scikit-learn comparison: `node tests/study.js`, then `python3 reference.py`, then `node build.mjs`. This needs Python with pandas and scikit-learn.

If you only want to change the roll number, you can search for `[ROLL NO.]` in `index.html` in a text editor and replace it there.

## Method
- Rows are split 60/20/20 with the same share at risk in each part (seed 461). Preprocessing is learned from training rows only. Settings and thresholds are chosen on validation rows. The test rows are scored once, after a button is pressed.
- Models are ranked by average precision, because only 15.4% of the students are at risk.
- Random numbers are seeded, so results repeat.

## Known limits
- The student data are from two Portuguese schools. The model says nothing about students elsewhere.
- Only about 20 validation and 20 test students are at risk, so scores are uncertain: one student moves recall by five percentage points.
- The face detector was trained on cartoons drawn by code, at one size. It is a demonstration.
- The bead scenes need WebGL, which every current browser has. Without it the text and figures still work.

## Credits
- Data: P. Cortez and A. Silva (2008), Student Performance, UCI Machine Learning Repository, doi 10.24432/C5TG7T, CC BY 4.0. The file was taken from a public GitHub copy and checked: 649 rows, 33 columns, no missing values.
- Course order and notation follow the MATH 461 Machine Learning Studio prototype by Prof. Dr. Imran Javaid.
- Libraries: KaTeX (MIT) and Papa Parse (MIT). Fonts: Mona Sans and STIX Two Text (SIL OFL).
- The visual approach was inspired by the gallery at motionin.design. No code, images or text were taken from it.
