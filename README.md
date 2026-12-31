# CutFoundry

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Turn a parts order into a low-waste bar layout, inspect individual cut offsets and carry progress into a CSV work sheet.

![CutFoundry packing fourteen parts onto six bars at 97.2 percent yield with two bars saved and a cut checklist below](./preview.png)

**[Download ZIP](https://github.com/bini804/CutFoundry/archive/refs/heads/main.zip)** · [Full screenshot](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and run `python -m http.server 8033 --bind 127.0.0.1` in this folder using Python 3.10+. Open http://127.0.0.1:8033/ in a modern browser. Local HTTP lets the browser load the worker. Stop with Ctrl+C.

## Try it

1. The example requests 14 pieces from 2,400 mm bars with 3 mm kerf. Cutting in input order and moving to the next bar whenever the current piece fails to fit uses eight bars. The solver proves six are sufficient and necessary. There are 368 mm of offcuts and 42 mm of kerf.
2. Select the 840 mm shelf on bar 1. It starts at 1,513 mm and ends at 2,353 mm. The remaining length after kerf is 44 mm.
3. Check the first piece and download **Cut sheet**. The CSV includes stock number, prefixed label, copy index, offsets, length, remaining stock, kerf and completion status.
4. Replace the input with `Beam 3000 4` and optimize. The oversized part is rejected and export is disabled until a valid run.

## Optimization and architecture

Each line contains a unique short label, integer length in mm and positive integer quantity. Include one kerf per piece, even the last. The [worker](./worker.js) runs the [solver](./engine.js) off the UI thread. Editing inputs cancels the previous worker. Replanning clears the local checklist.

The solver starts with first-fit decreasing and compares it with the input-order baseline. Lower bounds come from total material demand and the count of pieces longer than half a bar including kerf. It tries increasing bar counts, skipping placements with identical free space. Exhausting a smaller count proves it infeasible. A result is marked minimum only if its count equals the proven bound. The worker stops exact search after 100,000 visited states and otherwise reports the best plan with its lower bound.

To exercise exact search, enter 10 mm stock with 0 kerf and these abstract test sizes. First-fit decreasing uses three bars. Search finds two by pairing 6 with 2 and 2, then 5 with 3 and 2.

```text
A 6 1
B 5 1
C 3 1
D 2 3
```

## Verification and limits

Run `node --test test.cjs` with Node.js 20+. Eight tests include comparison with an independent exhaustive solver on 80 small jobs, worker messaging, cut sheet balance and search budget exhaustion.

One stock length, up to 120 pieces. Yield divides finished material by total purchased length. Segment widths include kerf. The sketch is illustrative. Refer to the numeric sheet for offsets. The model omits end trimming, defects, tolerances and machine constraints. Validate dimensions and allowances before use. This is a planning tool without machine controls.

## Local walkthrough

![Animated walkthrough of CutFoundry showing cut sheet with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/CutFoundry.git
cd CutFoundry
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Order and stock"] --> B["Worker optimization"]
    B --> C["Cut sheet"]
```

