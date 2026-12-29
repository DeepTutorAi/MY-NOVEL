# python build.py: art.py's drawings into xmas.src.css -> src/styles/_shared/hub-themes/xmas.css
import re, art
from pathlib import Path
here = Path(__file__).resolve().parent; pics = {"title": art.title(), "snow_l": art.SNOW_L, "snow_m": art.SNOW_M, "snow_r": art.SNOW_R, **art.ICON}
css = re.sub(r"@@(\w+)@@", lambda m: art.uri(pics[m[1]])[0], (here / "xmas.src.css").read_text(encoding="utf8"))
out = here.parents[3] / "src/styles/_shared/hub-themes/xmas.css"; out.write_text(css, encoding="utf8", newline="\n"); print(out, len(css.encode()))
