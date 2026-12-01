# creatorDM prototype: Hauls

A clickable concept prototype for Hauls, a library for the links and resources that creators send through comment-to-DM automations. It starts in a feed, follows a real comment-to-DM flow, shows the flooded inbox that results, and then shows the Hauls fix.

**Start here (pitch): https://araghupr26.github.io/creatordm-prototype/**

**Demo (try it yourself): https://araghupr26.github.io/creatordm-prototype/demo.html**

**Watch the demo play itself: https://araghupr26.github.io/creatordm-prototype/demo.html?play**

**Features (13 hover-to-play demos): https://araghupr26.github.io/creatordm-prototype/features.html**

Concept document (13 pages, flows, delivery rules, edge cases, proposed scope): [docs/drops-concept-v5.pdf](docs/drops-concept-v5.pdf). Product requirements (epics, stories, tasks, bugs): [docs/PRD.md](docs/PRD.md)

Educational concept by Archana Raghu Prasad. Not affiliated with Meta or Instagram. Handles and people are invented. All data is fake, and nothing here detects links from real messages.

## Use it

Open the live site above, or open `index.html` (the pitch) or `demo.html` from a download in a browser. The code view on github.com shows the source only. The site runs at the `github.io` address.

On a desktop, the left panel has two tabs. "Watch it play" runs a narrated tour that taps and scrolls the prototype on its own and says what it's doing at each step. Tapping the phone pauses it so you can take over. "Explore screens" lists every story step and extra screen. On a phone, use the Menu, Play and Next bar at the bottom.

URL options:

- `?play` starts the narrated tour on load.
- `?mini=N` runs a single looping mini-demo (0-11), used by the features page iframes.
- `#0` to `#16` jumps to a step in the story.
- `#x0` and up jumps to an extra screen (search, topics, edge cases, labels, creators).
- `?light` switches to the light theme.
- `?board` shows every screen side by side.

## Notes

Three pages: index.html (pitch), demo.html (prototype), features.html. pitch.html forwards to the pitch for old links. No dependencies and no build step. The pages ask search engines not to index them.
