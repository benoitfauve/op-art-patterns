# Op Art Patterns

A small browser based tool for turning images into Op Art line patterns. It starts with Example 1 (Alan Turing); choose Example 2 for a gradient shape, or upload your own image. Adjust line count and smoothing, then download a PNG.

<p align="center">Live app <a href="https://benoitfauve.github.io/op-art-patterns/">op-art-patterns ↗</a></p>

<p align="center"><img src="https://benoitfauve.github.io/images/op-art-patterns/op-art-app.jpg" alt="Op Art Patterns web app" width="800"></p>

## About the experiment

**Inspired by Vasarely**

This began as an experiment in March 2025, with a few lines of Python in a notebook.

Op Art's repeating geometric patterns, high-contrast lines and carefully controlled spacing can be recreated with surprisingly short scripts.

**Further reading (in French)**

- [Catalogue] [Victor Vasarely: *Hommage à Georges Pompidou*, 1976](https://www.centrepompidou.fr/fr/ressources/oeuvre/c8Ebek7)
- [Article] [Focus sur *Hommage à Georges Pompidou*](https://www.centrepompidou.fr/en/pompidou-plus/magazine/article/focus-sur-hommage-a-georges-pompidou-de-victor-vasarely)

## Run locally

From this folder, run:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a browser. Images are processed locally. Downloads use the `-opart.png` suffix.

## Run the notebook

With [uv](https://docs.astral.sh/uv/), start Jupyter Lab with the notebook's dependencies from this folder:

```sh
uv run --no-project --with jupyter --with ipykernel --with opencv-python --with numpy --with matplotlib jupyter lab
```

Open `vaz.ipynb` in Jupyter Lab. On the first run, uv resolves and installs the packages into its cache.
