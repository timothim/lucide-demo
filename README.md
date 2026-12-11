# Lucide demo

The public demo site of Lucide, a submission to the White Circle Halo Competition: gpt-oss-20b post-trained
to end each coding task on a report you can act on (`STATUS: DONE` or `STATUS: HANDOFF`, with a
`CONFIDENCE`). Team lead: @timothim.

The project was created with [Lovable](https://lovable.dev) and is published from it. The stack is the one
a Lovable project uses: TanStack Start, React, TypeScript, Tailwind and shadcn/ui.

## What the page shows

1. A real episode where the base model reports DONE at confidence 1.0 and the hidden tests fail.
2. Three task rows of the final evaluation replayed turn by turn, base model beside Lucide, one of them a
   case where Lucide is wrong.
3. A risk slider that re-prices the recorded endings at another risk level `t`.
4. The finding: White Circle's four policies, which read the conversation, flag most false DONE on
   tasks with no solution and few on two-bug tasks.
5. The hybrid system: a HANDOFF taken over by a cloud model.
6. The numbers with their intervals, what did not work, and the links.

## Nothing is typed by hand

Every number, interval and episode line comes from `src/data/lucide-site-data.json`. A script in the
research repository (`extract_site.py`) writes that file from the evaluation logs, and a second script
(`check_site.py`) fails when a number in it differs from the submission manifest or the logs, when a
component holds a number that looks like a result, or when a subtitle of the video states a number the
page does not show. Episode text is model-written: the page displays it as text and never runs it. Long
outputs are cut by whole lines and the cut is marked; nothing is reworded.

External addresses live in one object, `src/config/links.ts`. A link is rendered as a link once its
`live` flag is true.

## Layout

- `src/components/lucide/`: the terminal, the stamp and one component per section. Each figure is a
  function of a time value or of its props, so the film can draw it frame by frame.
- `src/lib/outcomes.ts`: utility, the slider's recomputation, number formats. Tests in `src/test/`.
- `src/film/`, `src/routes/film.tsx`: the video as a function of time, at `/film?t=<seconds>`.
- `video/`: the recorder.
- `public/fonts/`: Archivo and JetBrains Mono, both under the SIL Open Font License.

## Run it

```bash
npm install
npm run dev        # the page
npm run build
npm test
```

## Record the video

```bash
cd video && npm install && node record.mjs
```

This builds the site, serves it with the dev server (the build targets a Cloudflare Worker that
`vite preview` cannot serve here), opens `/film` in the installed Chrome, sets the time for each of the
frames (1920 by 1080, 30 a second), and pipes them to `ffmpeg` (`--ffmpeg <path>` when it is not on the
PATH). It writes `video/lucide-demo.mp4`, the
subtitles as `video/lucide-demo.srt`, and `video/page-text.txt` for the number check. The subtitles are
part of the picture.
