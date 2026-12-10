# NXE MLBB Profile — temporary handoff

This folder records the uploaded `faxml-profile-nxe.zip` handoff review.

## What was reviewed
- `index.html` is a standalone 1920×1080 (16:9) profile composition based on the Alight Motion XML layout.
- The design uses the original game-like composition: lobby/banner artwork, player identity, current and highest rank, match count, and win rate.
- The uploaded archive contains these visual assets: `1001892889.png`, `1001892894.png`, `1001893047.png`, `1001893048.png`, `E8F06C7DCC988B9E10660235826485C84E3D8A8A.png`, `Mythical Immortal.png`, `level-icon.png`, and the Ascender Sans font.

## Integration status
The archive references three files that are not included in the ZIP:
- `3C8569FD3AAF4D2183961B25251F118BF6D5A510.png` (hidden avatar frame)
- `BBD811E7BB4FB231272F84BD202B699897C7F422.png` (hidden profile photo)
- `8C12F0D3924C626E256A741BA1442750A71CE177.png` (visible name ribbon)

The missing visible ribbon means the standalone template should not be published as a finished page yet. The two other missing images are currently inside hidden elements, but should still be supplied if the original XML composition is to be preserved.

The ZIP has therefore been audited but is **not yet wired into the production profile route**. The existing app profile and API/data flow are left intact. This avoids publishing a broken standalone page or replacing working project assets with incomplete files.

## Next integration step
Add the three missing PNG assets (or approve a replacement for the ribbon), then port the 16:9 composition into the existing profile renderer and verify it against mobile and desktop screenshots.
