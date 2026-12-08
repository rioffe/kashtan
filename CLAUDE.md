# CLAUDE.md

Notes for Claude Code in this repository. What the game is: [README.md](README.md). How it is built: [ARCHITECTURE.md](ARCHITECTURE.md).

## The cat's model is never committed here

`models/cat.glb` is made from a pack bought on Fab ("Cats - Simple" by Radik Bilalov, in `models/catsimple/`) and licensed
for use in the game only. This repository is public, and the licence lets the model be shared on its own only through a
private repository, so neither the pack nor `models/cat.glb` is ever committed here (both are in `.gitignore`; never `git add
-f` them). The model is kept in the private `rioffe/kashtan-assets`, and the site's deploy (`.github/workflows/pages.yml`)
copies it in. The licence notice is at the top of `index.html`, in the README's License section and inside the model
(`asset.copyright`); keep it in all three. `LICENSE` stays MIT's plain text, so GitHub still recognises it.

## Re-exporting the cat

Needs the pack in `models/catsimple/` (from Fab; it is in no repository), Blender, and Node for `npx`.

1. Change `tools/cat_export.py`: the clips the game gets are its `CLIPS`, the coat is painted under `# ---- the coat ----`.
2. Run the two commands in its docstring, from the repository's root: Blender, headless, on the pack's
   `Cat_Simple_Anim_IP.blend`, writes `/tmp/cat-raw.glb` (the still channels pruned, the licence written in); glTF-Transform,
   at the version pinned there, compresses it into `models/cat.glb`. Check the notice survived:
   the JSON chunk's `asset.copyright` should start with `"Cats - Simple" by Radik Bilalov`.
3. Look at it in the game: serve the folder (`python3 -m http.server`, on a port other than 8765 if the user's own server
   holds it) and open the game; `?oldcat` shows the cat modelled in `index.html` instead, for comparison. A new clip is
   played through `cmPlay`; ARCHITECTURE's "Give the cat a new clip" says what else to mind.
4. If the triangles, bones, clips or size changed, update the `models/cat.glb` row in ARCHITECTURE's Files table and
   `cat_export.py`'s docstring, and rebuild the PDF (`spec2pdf.sh --no-click ARCHITECTURE.md`; its exit status of 1 at the
   end is harmless if it printed "Success!").
5. Publish: copy `models/cat.glb` into a clone of `rioffe/kashtan-assets` (beside this one: `../kashtan-assets`; if it is not
   there, `gh repo clone rioffe/kashtan-assets ../kashtan-assets`), commit and push it there, then rebuild the site, as a
   push there does not: `gh workflow run pages.yml --repo rioffe/kashtan`. Commit the changes here (the script, the docs) to
   `main` as usual.

The films read `models/cat.glb` from the working tree (`--new-cat` in `trailer/make_cat.py` and `make_hanukkah.py`), so a
re-export changes them too the next time they are made.
