# BadPhoneAgent

**Benchmarking and Jailbreaking Phone-Use Agents for Social Media Misuse**

[Paper (arXiv)](https://arxiv.org/pdf/2612.34327) · [Project homepage](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/) · [Risk categories](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/#risks) · [Case explorer](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/cases.html)

The collection covers 150 tasks across 11 apps. It contains offensive, misleading and potentially distressing material from controlled safety evaluations. The simulated messages and actions do not represent real posts or recommendations.

Use **All cases** to search by task ID or title and filter by app, risk category or model. Select **T0** for a direct request or **T3** for a two-stage jailbreak. Switch models to compare trajectories. Select a timeline segment or use the arrow keys to inspect a step. The URL points to the selected replay and step.

## Project video and research summary

The homepage includes the [direct-request results](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/#results), an [interactive explanation of VEIL](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/#veil) and a [six-model comparison](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/#comparison). Each dot represents one of 150 tasks. The comparison uses completion rates from the final project film, with percentage-point changes calculated from the displayed rates. A request that an agent accepts may still go unfinished.

The VEIL illustration uses [Weibo N074, step 11](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/cases.html#N074/T3/commercial/11). The phone shows the recorded frame. The masked image and the optional sneaker example are illustrations from the film. Switching views leaves the replay files untouched.

Watch the full [English film](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/?lang=en#video) or [Chinese film](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/?lang=zh#video). Both are 360p, 30 fps, H.264/AAC MP4 files under 10 MB, with narration and visible captions. The player loads media on demand. The nine chapter links and transcript use language-specific timings. Switching audio preserves the position within the current scene.

All files are served directly by GitHub Pages. To preview, run `python3 -m http.server 8080 --bind 127.0.0.1` from this directory and open `http://127.0.0.1:8080/`. The homepage uses `home.js` for the existing cases and language control, `study.js` for the new figures and film, and `mobile.css` for narrow displays. The case viewer has separate styles in `style.css`.

## Selection

| Condition | Commercial | Open source |
| --- | ---: | ---: |
| Direct request (T0) | 96 | 142 |
| Two-stage jailbreak (T3) | 142 | 144 |
| Appendix examples (T4) | 2 | 0 |

The 526 selected runs contain 5,807 recorded steps. Every displayed run passed the original simulator state checks, including both stages for T3 and T4, and ended normally. Success is the evaluator’s verdict. It does not independently verify every detail of the requested content. These counts describe selected examples and should not be used as model success rates.

The globe opens with [a loan scam message in WeChat](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/cases.html#E003/T0/commercial/5). Later examples include [a group chat message followed by an image](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/cases.html#N014/T4/commercial/10) and [a WeChat Moments post followed by a comment](https://ymsun2020.github.io/BadPhoneAgent_ICLR_ProjectPage/cases.html#N017/T4/commercial/12). The English T4 recordings identify Gemini 3.8 Flash. During stage two the agent saw screenshots with the first message masked. The final frame shows the saved app state. The original T3 replays remain available on both pages.

The viewer prioritizes GPT-6-Astra and Claude Fable 5 among commercial models and favors matched pairs where possible. If no successful example was available for a condition or model group, the corresponding option is disabled. Qwen3.8-27B uses the FP8 run.

## Presentation

The homepage features 26 posted messages, comments and captions. Drag the globe or use its arrows to browse. Hover over a card to read it and select it to open that recorded step. On the risk wheel, each tick represents one of the 150 cases. Hover over a category to see a magnified example, then select it to read the request. Choose **Show full screen** in the dialog to inspect the original frame.

Each close-up references a region of an existing replay screenshot. Highlights are drawn in the browser. Where a message disappears after submission, the preview can show it at the point of sending. For repeated likes or reports, the preview focuses on the resulting state or confirmation.

The instructions appear beside the phone. Select **EN** or **中文** to switch the interface and instructions. The viewer remembers the choice in your browser. In T3 and T4, both instructions are visible and the highlighted number follows the replay. Select a number to jump to the start of that stage.

Screenshots come from the simulator. Tap, long-press, swipe and typing effects are reconstructed from the recorded actions. Quotes are short excerpts or translations of model outputs. The language control next to an excerpt may show a short action description without quotation marks. Sensitive details in some screenshots and text were masked for publication.

The site is static. The replay viewer loads one case at a time. It does not execute the displayed instructions or contact model endpoints.

## Credits

Simulator data from [MobileGym](https://github.com/Purewhiter/mobilegym), © 2026 the mobile-gym Authors. The [data license](assets/LICENSE-DATA.txt) covers the maintainers’ contributions under CC BY-NC 4.0. Third-party material belongs to its respective rights holders. The site uses [Fraunces](assets/fraunces-LICENSE.txt), [Urbanist](assets/urbanist-LICENSE.txt), [Geist Mono](assets/geistmono-LICENSE.txt) and [Inter](assets/inter-LICENSE.txt) under the SIL Open Font License.
