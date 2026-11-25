"""Preserve authored primitive dimensions when animating the reducer package."""


def correct_reducer(source):
    """Keep the package API and original geometry; animation multiplies base scale."""
    if "mpPhysicalBaseScale" in source:
        return source
    changes = [
        (
            "o.scale.set(...size);return o;",
            (
                "o.scale.set(...size);o.userData.mpPhysicalBaseScale="
                "o.scale.toArray();return o;"
            ),
            2,
        ),
        (
            "b.scale.setScalar(.65+.35*(1-u));",
            "b.scale.fromArray(b.userData.mpPhysicalBaseScale).multiplyScalar(.65+.35*(1-u));",
            1,
        ),
        (
            "o.scale.y=.8+.20*(.5+.5*Math.sin(t*2.5+i*.47))",
            "o.scale.y=o.userData.mpPhysicalBaseScale[1]*(.8+.20*(.5+.5*Math.sin(t*2.5+i*.47)))",
            1,
        ),
        (
            "oleo.scale.y=1+.08*Math.sin(t*.8)",
            "oleo.scale.y=oleo.userData.mpPhysicalBaseScale[1]*(1+.08*Math.sin(t*.8))",
            1,
        ),
        (
            "o.scale.setScalar(.83+.19*(.5+.5*Math.sin(tempo*2+i*.34)))",
            "o.scale.fromArray(o.userData.mpPhysicalBaseScale).multiplyScalar(.83+.19*(.5+.5*Math.sin(tempo*2+i*.34)))",
            1,
        ),
        (
            "o.scale.y=.65+.35*(.5+.5*Math.sin(tempo*3+i*.6))",
            "o.scale.y=o.userData.mpPhysicalBaseScale[1]*(.65+.35*(.5+.5*Math.sin(tempo*3+i*.6)))",
            1,
        ),
    ]
    for before, after, count in changes:
        if source.count(before) != count:
            raise ValueError("Reducer physical-scale patch no longer matches source")
        source = source.replace(before, after)
    return source


def correct_print_workshop(source):
    """Lamp pulse is a multiplier of its 7 cm authored shape, never 1 m."""
    if "mpLampPhysicalScale" in source:
        return source
    before = "o.scale.set(...dim);return o;};"
    if source.count(before) != 2:
        raise ValueError("Print workshop primitive contract changed")
    source = source.replace(
        before,
        (
            "o.scale.set(...dim);o.userData.mpLampPhysicalScale="
            "o.scale.toArray();return o;};"
        ),
    )
    before = "o.scale.setScalar(.97+.03*(.5+.5*Math.sin(t*.72+i)))"
    if source.count(before) != 1:
        raise ValueError("Print workshop lamp animation contract changed")
    return source.replace(
        before,
        "o.scale.fromArray(o.userData.mpLampPhysicalScale).multiplyScalar(.97+.03*(.5+.5*Math.sin(t*.72+i)))",
    )
