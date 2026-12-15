# Offline Bibles

## Bundled KJV

The installer includes the King James Version from eBible.org (`eng-kjv2006`). It is public domain and preserves the capitalised `LORD` wording.

The build downloads `eng-kjv2006_usfm.zip`, checks the pinned SHA-256, converts it to FreeShow's `.fsb` JSON format, and verifies:

- 66 books.
- 31,102 verses.
- Exact text for John 3:16, Psalm 23:1, Esther 8:9, and Revelation 22:21.

During installation, the Bible is copied to `Documents\FreeShow\Bibles\KJV.fsb`. If a KJV file already exists there, it is not overwritten.

The KJV file is generated during CI and is not committed to git.

## Copyrighted translations

NKJV, NIV, AMP, and similar translations are not downloaded, scraped, or bundled. Churches may import a licensed Bible file through FreeShow's existing Bible import screen. Hydra does not relabel imported text as KJV.

## Default translation

The KJV is the only bundled translation. On a clean installation it is available immediately without internet. A future build can pin the default translation explicitly once the settings key is confirmed on a clean Windows profile.
