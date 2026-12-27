# Photo Dates Free
A local Google Takeout date checker for people moving their photo library. Match JPEGs to JSON sidecars, inspect uncertain matches, download a review CSV and save individual copies with a missing EXIF capture date restored. English and Simplified Chinese.

[Open the free tool](https://photodates.pages.dev/try/) · [Download the offline edition](https://photodates.pages.dev/photo-dates-free.zip) · [使用说明](https://photodates.pages.dev/zh/)

![A sample JPEG has no DateTimeOriginal. The repaired copy has the timestamp 2019-06-29 17:05:00 UTC.](example.png)

## Run locally

1. Download or clone this repository. With Node.js 22 or later, run `node free.cjs` in its root. No packages to install.
2. Open `build/Photo Dates Free.html` with a recent desktop Chrome or Edge browser. It works offline.
3. Use the synthetic exercise first. Select UTC and save a copy of Harbor.jpg. Check Date taken in a photo viewer. To inspect a copy with ExifTool, run `exiftool -DateTimeOriginal -OffsetTimeOriginal "your-copy.jpg"`. The expected values are `2019:06:29 17:05:00` and `+00:00`. The original stays unchanged.

## Which date is missing?

File creation and modification times often reflect when a file was saved. Check the embedded capture date first. Existing EXIF capture dates are protected, even if they look wrong. Do not delete JSON files or overwrite duplicate names when extracting Takeout parts. Select the folder, or choose a media file and its JSON together.

- Matches stay within the same directory. The app understands common names such as `Harbor.jpg.supplemental-metadata.json` and `Hills.jpg.supplemental-metadata(1).json`. Ambiguous matches and conflicting titles are skipped.
- Only `photoTakenTime.timestamp` is used. The upload time in `creationTime` is not a substitute. The default is UTC. Choose the time zone where the photo was taken and process different trips separately. Valid years are 1900 through 2099, excluding Unix timestamp zero.
- On supported JPEGs without a date, the app adds DateTimeOriginal and OffsetTimeOriginal to a copy without recompressing pixels. Some JPEGs including motion photos are unsupported. Check your destination app before importing an entire library.
- Other supported types, including PNG, HEIC, MOV and MP4, can be saved as byte-identical copies with dated names. This does not change their internal metadata. No album migration, GPS repair or duplicate removal.
- Up to 40,000 files per scan, including 15,000 media items. Media over 512 MiB or JSON over 1 MiB are skipped. Use smaller folders on limited hardware.

The app works in memory. No file uploads, analytics, persistent file storage or account. Product links open a website only when selected. Reports can contain private names and paths. Repaired photos may still have location data. Keep a backup. Never post your photos, Takeout JSON, order details or reports in public issues.

## Use and pricing

Vid2Prompt provides this source for inspection and local builds. You may use the free edition for your own personal or business work and keep your output. The free edition has no time limit. The separate [batch edition](https://photodates.pages.dev/#buy) adds ZIP downloads in year and month folders with reports for US$9 once per user. Tax may apply. The batch edition is not included here.

Photo Dates is independent of Google. For help, contact support@vid2prompt.com using the synthetic exercise. See [Google's export instructions](https://support.google.com/photos/answer/3024190?hl=en) for details about Takeout.
