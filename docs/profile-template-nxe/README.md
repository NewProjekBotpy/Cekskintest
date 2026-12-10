# NXE MLBB Profile — demo handoff

This folder records the uploaded `faxml-profile-nxe.zip` demo template.

## Demo scope
- `index.html` is a standalone 1920×1080 (16:9) profile composition based on the supplied Alight Motion XML layout.
- The intended look is a game-like MLBB profile: player identity, rank, match count, win rate, and background artwork in one composed banner.
- This is a **visual demo for the avatar/profile direction**, not a production profile page and not a release blocker.

## Included assets
The ZIP includes:
- `1001892889.png`
- `1001892894.png`
- `1001893047.png`
- `1001893048.png`
- `E8F06C7DCC988B9E10660235826485C84E3D8A8A.png`
- `Mythical Immortal.png`
- `level-icon.png`
- Ascender Sans font

## Optional referenced assets not in the ZIP
- `3C8569FD3AAF4D2183961B25251F118BF6D5A510.png` (hidden avatar frame)
- `BBD811E7BB4FB231272F84BD202B699897C7F422.png` (hidden profile photo)
- `8C12F0D3924C626E256A741BA1442750A71CE177.png` (visible name ribbon)

These missing files are documented for later visual refinement. Their absence does not block keeping this template as a demo reference.

## Integration boundary
The current application profile route and API/data flow remain unchanged by this demo handoff. The standalone template is not yet wired into the production profile renderer. Existing catalog, poster generation, and skin-selection behavior are preserved.
