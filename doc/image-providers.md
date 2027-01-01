# Connecting a service that makes pictures

A comparison of OpenAI, Google and OpenRouter, for [#228](https://github.com/trebizondoculpepper/plotty2/issues/228). It was written on 31 December 2026 from their public documentation only. Nobody made an account, a key or a picture for it. **The owner chooses the provider before anything is built.**

## Recommendation

**OpenRouter.** It is the only one of the three that documents how someone can connect their own account to a page that has no server. The author agrees on OpenRouter's own page, and Plotty never sees a password. The key it gets back can have a limit in dollars and an end date. It also reaches OpenAI's and Google's picture models, so choosing it doesn't rule those out.

**Update of 1 January 2027: the owner chose OpenRouter, and wants to connect once and stay connected until they remove it.** So keeping the key for one visit only, as this page first advised, is not what will be built. [Staying connected](#staying-connected) says what that takes.

**A page alone can't do it safely.** In the page, the key may be in memory and nowhere else, and then it is gone when the page is closed or loaded again. OpenRouter itself says never to keep such a key in the storage of a browser.

**One thing has to be tried first:** none of the pages says whether OpenRouter's service for pictures accepts requests straight from a web page. Their example for connecting runs in a browser, which suggests it, and doesn't prove it.

## Can a page without a server connect?

|                                    | OpenRouter                                                                                                                                         | Google (Nano Banana)                                                                                                                                                                                                                                           | OpenAI                                                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| How an author connects             | [Signs in at OpenRouter and agrees](https://openrouter.ai/docs/guides/overview/auth/oauth) (OAuth with PKCE). No secret of the app is mentioned    | Pastes a key. A [sign-in for web pages](https://developers.google.com/identity/oauth2/web/guides/use-token-model) exists, but the [guide for this service](https://aistudio.google.com/docs/oauth) shows it only for programs on a computer, in a test setting | Pastes a key. No sign-in for other people's apps was found                                                                   |
| What they say about keys in a page | Never keep one in the browser's storage. A key without a limit [doesn't belong in a page](https://openrouter.ai/docs/api/reference/authentication) | [Never in a finished app](https://aistudio.google.com/docs/api-key). Use a server in between                                                                                                                                                                   | [Never in a browser](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety). Use a server in between |
| Short-lived keys                   | The key can end after 1 hour, 1 day or longer                                                                                                      | [Only for live conversations](https://aistudio.google.com/docs/live-api/ephemeral-tokens), and a server has to make them                                                                                                                                       | [For servers and other machines](https://developers.openai.com/api/docs/guides/workload-identity-federation), not for people |
| Limit on spending                  | In dollars for each key, asked for while connecting                                                                                                | Not looked into                                                                                                                                                                                                                                                | Monthly limits in the account                                                                                                |
| Without a Plotty server            | **Yes, as documented**                                                                                                                             | Not as documented                                                                                                                                                                                                                                              | Against their advice                                                                                                         |

## What it costs and what happens to the words

|                   | OpenRouter                                                                                                                                                                                               | Google                                                                                                                                                      | OpenAI                                                                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Price             | The provider's own price, and [5.5% when buying credit](https://openrouter.ai/docs/faq), at least $0.80                                                                                                  | From about [3 to 13 cents for a picture of ordinary size](https://aistudio.google.com/docs/pricing), up to about 34 cents for the largest. No free pictures | [By the amount of data](https://developers.openai.com/api/docs/guides/image-generation), $30 for a million units of picture. The guide gives no price for one picture |
| Pictures to go by | [Up to 16](https://openrouter.ai/docs/guides/overview/multimodal/image-generation), fewer for some models                                                                                                | [Up to 14](https://aistudio.google.com/docs/image-generation)                                                                                               | Several                                                                                                                                                               |
| What is kept      | [Not the words or the answers](https://openrouter.ai/docs/guides/privacy/data-collection), unless the author allows it. The provider behind it can keep them, and a request can ask for one that doesn't | Used to improve Google's products on the free plan, not on the paid one                                                                                     | Not stated on the pages that were read                                                                                                                                |
| Also              | One more company sees the request                                                                                                                                                                        | Every picture has an invisible mark that says a computer made it                                                                                            | The organisation may have to prove who it is first                                                                                                                    |

Prices and names of models change often. Look at the pages again before building.

## Where a key could be kept

| Place                          | Verdict                                                                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Memory of the page**         | The only place in a page. Nothing stays on the device, and the author connects again on each visit, which the owner doesn't want                                                              |
| `localStorage`                 | Ruled out by the ticket. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html) says any script on the page can read it, and so can a person at the computer |
| `sessionStorage`               | Ends with the tab, but any script on the page can read it, and OpenRouter names it among the places to avoid                                                                                  |
| IndexedDB, also when encrypted | OWASP advises against secrets there. A key that can't be exported stops copying, but a hostile script can still use it                                                                        |
| The browser's password manager | [For names and passwords](https://developer.mozilla.org/en-US/docs/Web/API/PasswordCredential), experimental, and missing in some of the most used browsers                                   |
| The keychain of the computer   | **Recommended,** in an installed app. No way for a web page to use it was found                                                                                                               |

Memory isn't perfect either. A hostile script that runs in Plotty while the author is connected could use the key, and [the standard for such apps](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps) says no page can fully prevent that. The limit in dollars and the end date keep the damage small.

## Staying connected

For [#712](https://github.com/trebizondoculpepper/plotty2/issues/712), written on 1 January 2027 from public documentation. Nothing was built, and no account, key or service was made. **The owner decides.**

### Recommendation

**Plotty as it is today, a page without a server, has no safe way to stay connected. Wait for the desktop app, and keep the key in the keychain of the computer there.** Until then, leave [#230](https://github.com/trebizondoculpepper/plotty2/issues/230) blocked and build nothing for the web page.

It is the smallest way that keeps what Plotty promises. OpenRouter names the keychain itself as [a right place for the key on a desktop](https://openrouter.ai/docs/guides/overview/auth/oauth). Nobody else gets the key or the words, no account is needed, and nothing has to be run or paid for every month. The desktop app is being [studied anyway](https://github.com/trebizondoculpepper/plotty2/issues/758), and this alone is no reason to build it.

If pictures on the web page matter sooner, the server below is the only way that stays connected. It is a larger decision, since Plotty would then hold keys that can spend other people's money.

### The two ways compared

|                                                  | The keychain, in a desktop app                                                                                                             | A small server of Plotty's own                                                                                                                                                                                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where the key is                                 | On the author's computer, looked after by its system                                                                                       | In Plotty's database, encrypted. The page never gets it                                                                                                                                                                                                             |
| Who can use it                                   | Whoever is signed in to the computer as the author                                                                                         | Whoever has the browser with its cookie, and whoever runs the server                                                                                                                                                                                                |
| How one author is kept from another              | The system keeps its users apart                                                                                                           | A long random number for each browser, in a [cookie that no script can read](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps). Without accounts, that number is all that says who it is                                                   |
| On another device, or after clearing the browser | Connect again there                                                                                                                        | Connect again. The old key stays on the server, unused, until it is deleted for its age                                                                                                                                                                             |
| What goes through Plotty                         | Nothing. The app asks OpenRouter itself                                                                                                    | Every request, with its description and pictures, since the page may not have the key                                                                                                                                                                               |
| If it goes wrong                                 | One author's key is stolen with their computer                                                                                             | The keys of all authors at once                                                                                                                                                                                                                                     |
| A hostile script in Plotty                       | Can ask for pictures while the app is open, if the app lets its page do so. It can't read the key if only the inner part of the app has it | [Can ask for pictures through the server](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps) while the page is open, and can't read the key                                                                                                 |
| What it costs                                    | Nothing more than the desktop app, whose [signing](https://github.com/trebizondoculpepper/plotty2/issues/758) is looked into there         | Cloudflare, as an example: [free up to 100,000 requests a day, or from $5 a month](https://developers.cloudflare.com/workers/platform/pricing/). More than that, somebody's time: updates, limits against misuse, a privacy notice, and what to do after a break-in |
| What has to be decided first                     | Whether there will be a desktop app                                                                                                        | Whether Plotty gets a server at all. [The specification](spec/index.md) says that it works without one, and GitHub Pages only [serves files](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)                               |

**Pictures are paid for by the author either way,** at OpenRouter.

**For a desktop app:**

- With Electron, its [safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage) does this. On Windows other programs of the same user can still read the key. On a Linux without a keyring, it only looks encrypted, and Plotty must see that and keep the key for one visit instead.
- With Tauri, its official store for secrets, [Stronghold](https://v2.tauri.app/plugin/stronghold/), is a file that a password opens, and not the keychain. The author would have to type that password. A package for the keychain [exists](https://docs.rs/crate/tauri-plugin-keyring-store/latest), is not from Tauri, and is young. It would have to be looked at first, or a few lines written for it.
- Connecting works: OpenRouter sends the author back to an address on their own computer, on any port.

**Ruled out:** anything kept in the browser, also encrypted, and also when a passkey opens it. OpenRouter and the ticket both say so, and a hostile script could use the key whenever it is open. Keeping it in the story or a file is ruled out too.

### When a connection ends

|                           | What happens                                                                                                                                                                                                | What the author sees                                                                                                                                           |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Disconnect**            | Plotty deletes its key. That is all it can do: OpenRouter only lets a [management key](https://openrouter.ai/docs/api/api-reference/api-keys/delete-an-api-key) delete keys, and Plotty must never have one | "Disconnected. The key still works at OpenRouter until it ends or you delete it there", with a link to [the list of keys](https://openrouter.ai/settings/keys) |
| **Deleted at OpenRouter** | The next request is refused with 401, "Invalid API key". Requests can [go through for up to five minutes](https://openrouter.ai/docs/api/api-reference/api-keys/delete-an-api-key) after it was deleted     | "OpenRouter no longer accepts the connection", and "Connect again". Plotty deletes its key then                                                                |
| **Expired**               | The next request is refused with 401, "API key expired"                                                                                                                                                     | The same, saying that it has expired                                                                                                                           |
| **The limit is used up**  | Requests are refused, and the key still works once the limit is raised                                                                                                                                      | That the limit is reached, with the link. It stays connected                                                                                                   |

Nothing is tried again by itself, so that nothing is paid for twice. Plotty stays usable in every case, and what the author had written for the picture stays.

**A connection that stays should still be limited.** OpenRouter's keys have [no limit and no end](https://openrouter.ai/docs/guides/overview/auth/oauth) unless the app asks for them. Plotty should ask for a limit, such as $10, and an end after a year, and say both before connecting. The author can change them on OpenRouter's page. An end after a year means connecting again once a year. "Never" is possible, and a forgotten key would then work for ever.

### Decisions for the owner

1. **Wait for the desktop app, or run a server?** Recommended: wait.
2. **A key that ends after a year, or never?** Recommended: a year, with a limit in dollars.

### Not known

- No page of OpenRouter that was read says that the app can end a key with the key itself, or offers a way to renew one without the author.
- Neither way was tried, and whether the free plan of a server is enough for passing on large pictures was not looked into.
- The part of the standard on servers was read in [its last draft](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps), partly as a summary. It has since been published as RFC 10017, which was not compared.

## How connecting would work

1. In System Settings, the author reads what connecting means, what it can cost and what is sent, and presses "Connect to OpenRouter".
2. Plotty keeps the story first, as always, and opens OpenRouter's page. It asks for a key with a limit and an end, as in [Staying connected](#staying-connected). The author can change both there.
3. OpenRouter sends the author back with a code that works once, for ten minutes. Plotty exchanges it for the key, and takes the code out of the address at once.
4. While it is connected, System Settings says so, with the limit and "Disconnect".

Between steps 2 and 3 the page needs a random word to prove that it is the one that asked. That word may be in `sessionStorage` until the author is back, as OpenRouter's guide says. It is worth nothing afterwards, and is removed.

**Disconnecting** makes Plotty forget the key at once. The key itself still works until it ends, and no way to delete it from a page was found in the pages that were read. So Plotty says that, and links to [OpenRouter's list of keys](https://openrouter.ai/settings/keys), where the author can delete it.

## Rules for whoever builds it

- The key and the code never get into a story, a copy kept on the device, an export, a log or a report of an error. Check the diagnostics in particular, since they can hold addresses of pages and requests.
- Nothing is sent and nothing is charged until the author has seen the request and confirmed it, as in [Asking for a picture](spec/story-model.md#asking-for-a-picture). Ask for providers that keep nothing.
- Take pictures as data in the answer and not as a link, since anyone who has such a link can open it for a day.
- Everything else in Plotty works without a connection and offline.
- Connecting, the state and disconnecting work with the keys and a screen reader, and a change of state is announced. The author can take as long as they like, and an expired code gives a clear message with a way to try again.
- Tests use a made-up provider.

## What isn't known

- Whether requests for pictures are accepted from a web page. If they aren't, a page without a server can't use this one either, and the choice is open again.
- Whether an author needs to buy credit before the first picture. The guide says to add credit to get started.
- Whether Google's sign-in for web pages works for its pictures, and what checks Google asks of the app.
- What OpenAI keeps, and for how long.
- Some figures come from summaries of long pages and weren't compared with the page itself: Google's prices, and the smaller details of OpenAI's and OpenRouter's picture guides.
