# __TITLE__

Scaffolded by `kit init`. Edit the brief, storyboard, and script before rendering.

## Next steps

1. Rewrite `brief.md`, `motion-storyboard.json`, and `script.json` for your topic.
2. Validate the storyboard:

   ```bash
   python3 scripts/check_storyboard.py .
   ```

3. Complete an independent eleven-check review in `review-input.json`, then:

   ```bash
   node scripts/video-explainer.mjs review . --input ./review-input.json
   node scripts/video-explainer.mjs render .
   ```

4. Verify the MP4 and run an independent rendered-output review before any publication workflow.

This scaffold refuses to unlock render until review statuses are real `pass` values from an independent reviewer. The kit never uploads or publishes.
