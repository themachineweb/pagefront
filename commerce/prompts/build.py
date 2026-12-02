"""Assemble the built prompts from the sources in this folder's two routes.

The chat route, `chat-route/`: a phase has a core and one section per platform: the write
phase `write-core.md` and `write-platform-<name>.md`, the serve phase `serve-core.md` and
`serve-platform-<name>.md`, the link phase `link-core.md` and `link-platform-<name>.md`, the
check phase `check-core.md` and `check-platform-<name>.md`.
`<!-- platform -->` in the core is replaced by the platform's section.
Output: chat-route/<phase>-<platform>-chat.md.

The code route, `code-route/`: one prompt per platform for all four phases, built from
`code-core.md` and `code-platform-<name>.md`. Its passages shared with the chat route are not
retyped: `<!-- include FILE ... -->` copies them from the chat route's sources at build time,
so the two routes cannot drift apart, and the build fails where an included passage has
moved. Forms:
    <!-- include FILE -->                      the whole file
    <!-- include FILE body -->                 the whole file without its first (heading) line
    <!-- include FILE section="NAME" -->       the body of the `## NAME` section (or `### NAME`)
    <!-- include FILE from="A" to="B" -->      from the line starting with A up to, not including,
                                               the line starting with B (to="" : end of file)
Output: code-route/code-<platform>.md.

The outputs are committed with the sources, so the site build never runs Python. See README.md.
    python3 commerce/prompts/build.py            build every phase and platform, both routes
    python3 commerce/prompts/build.py serve      build one chat phase
    python3 commerce/prompts/build.py code       build the code route
"""
import pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
CHAT = HERE / "chat-route"
CODE = HERE / "code-route"
# phase: (core file, prefix of its platform sections)
PHASES = {
    "write": ("write-core.md", "write-platform-"),
    "serve": ("serve-core.md", "serve-platform-"),
    "link": ("link-core.md", "link-platform-"),
    "check": ("check-core.md", "check-platform-"),
}

def build(phase, platform):
    core_file, prefix = PHASES[phase]
    core = (CHAT / core_file).read_text()
    section = (CHAT / f"{prefix}{platform}.md").read_text()
    assert core.count("<!-- platform -->\n\n") == 1
    return core.replace("<!-- platform -->\n\n", section)

INCLUDE = re.compile(r'<!-- include (\S+)((?: \w+(?:="[^"]*")?)*) -->\n')

def include(m):
    lines = (CHAT / m.group(1)).read_text().split("\n")
    opts = dict(re.findall(r'(\w+)(?:="([^"]*)")?', m.group(2)))
    if "section" in opts:
        heads = [i for i, l in enumerate(lines) if re.fullmatch(r"#{2,3} " + re.escape(opts["section"]), l)]
        assert len(heads) == 1, (m.group(0), heads)
        level = lines[heads[0]].split(" ")[0]
        end = next((j for j in range(heads[0] + 1, len(lines))
                    if lines[j].startswith("#") and len(lines[j].split(" ")[0]) <= len(level)), len(lines))
        part = lines[heads[0] + 1:end]
    elif "from" in opts:
        starts = [i for i, l in enumerate(lines) if l.startswith(opts["from"])]
        assert len(starts) == 1, (m.group(0), starts)
        if opts.get("to"):
            ends = [j for j in range(starts[0] + 1, len(lines)) if lines[j].startswith(opts["to"])]
            assert ends, m.group(0)
            part = lines[starts[0]:ends[0]]
        else:
            part = lines[starts[0]:]
    else:
        part = lines[1:] if "body" in opts else lines
    return "\n".join(part).strip("\n") + "\n\n"

def build_code(platform):
    core = (CODE / "code-core.md").read_text()
    section = (CODE / f"code-platform-{platform}.md").read_text()
    assert core.count("<!-- platform -->\n") == 1
    text = core.replace("<!-- platform -->\n", section)
    text = INCLUDE.sub(include, text)
    assert "<!-- include" not in text
    return re.sub(r"\n{3,}", "\n\n", text)

def write_code():
    for p in sorted(CODE.glob("code-platform-*.md")):
        name = p.stem.removeprefix("code-platform-")
        out = CODE / f"code-{name}.md"
        out.write_text(build_code(name))
        print(f"code-route/{out.name}", len(out.read_text()), "chars")

if __name__ == "__main__":
    args = sys.argv[1:]
    for phase in [a for a in args if a != "code"] or ([] if args else PHASES):
        _, prefix = PHASES[phase]
        for p in sorted(CHAT.glob(f"{prefix}*.md")):
            name = p.stem.removeprefix(prefix)
            out = CHAT / f"{phase}-{name}-chat.md"
            out.write_text(build(phase, name))
            print(f"chat-route/{out.name}", len(out.read_text()), "chars")
    if not args or "code" in args:
        write_code()
