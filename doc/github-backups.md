# Saving versions to the author's own GitHub repository

A study for [#735](https://github.com/trebizondoculpepper/plotty2/issues/735), of 1 January 2027. It comes from GitHub's public documentation and a made-up server on one computer. Nobody signed in, used a real token or wrote to a repository for it. **Nothing is built, and building needs its own approval.**

## Recommendation

**If this is built, begin with a token that the author makes for one private repository, pasted in for the visit.** It is the only way that GitHub's documentation supports from a page without a server. Plotty keeps the token in the memory of the tab, so loading the page again asks for it again.

**It suits few authors.** Making such a token takes a dozen choices on GitHub's pages, on every visit or with the token kept somewhere else, such as a password manager. A sign-in with one button is far better, and needs a small server. So:

1. Leave it for now. Download story already gives a file that can be put into any repository, and browser autosave goes on by itself.
2. If authors ask for it, build the version with a token first. Everything after the sign-in is the same for both.
3. Add the sign-in when Plotty has a server for another reason.

**Don't use the device flow in the page.** It isn't confirmed that it works there, and GitHub advises against it.

## Ways to connect

|                        | A token for one repository                                                                                                                                                                | A GitHub App with a small server                                                                                                                                                                                              | Device flow in the page                                                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What the author does   | Makes a [fine-grained token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) and pastes it                           | Presses "Connect", agrees on GitHub, and chooses the repository there                                                                                                                                                         | Types a code on GitHub                                                                                                                                                                                                                            |
| Without a server       | **Yes.** [Any page may call](https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests) `api.github.com`, also with `PUT` and `Authorization` | **No.** The exchange of the code [needs the app's secret](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app), and PKCE doesn't replace it | **Unconfirmed.** It needs no secret, but its addresses are on `github.com`, and no page says that other sites may read their answers                                                                                                              |
| What it can reach      | One repository, with Contents to read and write. Every token can also read public repositories                                                                                            | The repositories where the author installed the app, with Contents to read and write                                                                                                                                          | As the GitHub App                                                                                                                                                                                                                                 |
| How long it lasts      | As the author chooses, 30 days unless changed                                                                                                                                             | 8 hours                                                                                                                                                                                                                       | 8 hours                                                                                                                                                                                                                                           |
| How it is taken back   | Deleted in GitHub's settings. Closing the tab only makes Plotty forget it                                                                                                                 | Revoked or uninstalled in GitHub's settings                                                                                                                                                                                   | As the GitHub App                                                                                                                                                                                                                                 |
| What speaks against it | Many steps, and the author has to get the permissions right                                                                                                                               | Someone has to run, watch and pay for a server that sees tokens pass                                                                                                                                                          | GitHub [advises against it](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/best-practices-for-creating-a-github-app) except where there is no browser, since a stranger can use it to trick people into agreeing |

An OAuth app isn't in the table, since its access to private repositories can't be limited to one.

### What is known about the device flow

- The page about [OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) says for the flow with a code that CORS pre-flight requests aren't supported. It says nothing for the device flow.
- [Someone who tried it](https://www.zonca.dev/posts/2025-01-29-github-auth-browser-device-flow) says that it is blocked in a browser, and used a server in between.
- In the trial below, a browser refused to show the page an answer without the CORS headers, also for a simple request without a pre-flight.

One request without an account from https://plotty.stodge.org/ would settle it. #735 doesn't allow a live test, so none was made. Even if it worked, GitHub's advice would speak against it.

### The smallest server

One address that takes the code and the PKCE verifier, adds the app's secret, asks GitHub for the token and hands it to the page. It answers only to Plotty's own address, and keeps and logs nothing. It never sees a story: the page sends those to GitHub itself. The token for renewing isn't handed on, so after 8 hours the author connects again.

## The flow

1. **Connect.** The author makes an empty private repository for stories only, connects it, and names it in Plotty. The page says that the token is forgotten when it is loaded again. The field for the token isn't kept by Plotty, and the token never goes into a story, storage, an address, a report or the log.
2. **Save to GitHub.** Only when the author presses it. Plotty asks GitHub about the repository and the file, then writes. Nothing is sent in the background.
3. **Say what happened.** "Saved to GitHub" with a link to the version, only after GitHub has confirmed it. Otherwise it says what went wrong, and the story stays as it was in the browser.

Autosave, versions in the browser and Download story don't depend on any of this.

### Before each write

- **Is it private?** [Ask for the repository](https://docs.github.com/en/rest/repos/repos#get-a-repository), and go on only when `private` is true **and** `visibility` is "private". Public, internal, missing or unreadable all stop it, before anything of the story is sent. Ask again for every save. Someone could still make the repository public in the moment between, or later with all its versions, so the page says so once.
- **Has the story changed?** Git names a file's content by a hash that the page can work out itself. When it is the one that GitHub has, nothing is written and no empty version is made.
- **Is it still the version this tab knows?** When GitHub has another one, stop. Offer to download the one on GitHub, or to save this story as a file of its own. Don't offer to write over it, and never merge.

### The write

[One request](https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents) makes one commit: `PUT /repos/{owner}/{repo}/contents/{path}` with the content, and with the `sha` of the version this tab knows. GitHub refuses it when the file has changed since. A new file is sent without a `sha`, and then refused when there is one already. The commit says "Save" with the time, and no words of the story.

It counts as saved only when the answer has a commit, and the hash of the content is the one that the page worked out.

**When no answer comes, it isn't known whether it was saved.** Ask for the file again: the page's own hash means that it was. The trial showed why a refusal needs the same look: the connection broke after a write, the browser sent it once more by itself, and the second one was refused as out of date although the story was there.

Offline, nothing is queued. The author presses again later.

### Names

- **One folder for each story, with one file whose name never changes:** `stories/<id>/story.story.ts`. GitHub shows the earlier versions of a file by its path, so a path made from the title would break the history at each new title.
- **The id** is random and made at the first save. A story file has none today, and the title can't stand for it, since two stories may share one.
- **Where the id is kept** is open. In the story file, it goes along to another computer, but a copy of the file then points at the same folder. On the device, it is lost with the browser's data, and the author has to choose the folder again. The second is safer and changes no story file, so it is suggested. Choosing a folder compares nothing by title, and shows the title and date of what is in it.

### Large stories

Pictures are inside the story file, so it can have many megabytes.

- GitHub [refuses files above 100 MiB](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github) and warns from 50. Content is sent as base64, which makes the request a third larger. The limit of this one request isn't documented.
- Each version can add nearly the whole file again, since pictures hardly shrink. GitHub advises to stay below 1 GB for a repository. A story of 20 MB can reach that after about 50 versions.
- So show the size before the first save, warn above 10 MB, and refuse above 50 MB with Download story as the way out. These two numbers are suggestions. Only a test against GitHub, which needs approval, can tell whether 50 MB goes through.
- Files above 1 MB [are read](https://docs.github.com/en/rest/repos/contents#get-repository-content) in raw form only, up to 100 MB.

### Getting an earlier version back

Without Plotty, and also when Plotty is gone: open the file on GitHub, choose "History", choose the version, view the file, download it, and open it with "Upload story".

In Plotty, later: [list the commits](https://docs.github.com/en/rest/commits/commits#list-commits) of the file with their dates, and read the chosen one. It opens like any file that the author loads: checked first, and as a story of its own, so the present one isn't replaced.

## What was tried

A page in Chromium spoke to a made-up GitHub on the same computer, which gave the headers and answers that the documentation describes. Names, token and stories were invented. No request went anywhere else.

| Trial                                                    | Result                                                                                    |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Asking for a sign-in code where CORS headers are missing | The browser blocks the answer, with and without a pre-flight                              |
| First save, and a second one with changes                | Two versions, each confirmed by its hash                                                  |
| Saving the same again                                    | Nothing written                                                                           |
| A tab that knows only an older version                   | Stopped before writing                                                                    |
| Two tabs at the same moment                              | One is saved, the other refused (409)                                                     |
| The answer is lost                                       | The browser sent it again and got a refusal. Asking for the file showed that it was saved |
| A public repository, an internal one, and offline        | Nothing written                                                                           |
| Reading the first version again                          | The same words, with accents and dashes                                                   |
| A story of 10 MB and one of 40 MB                        | Both are prepared, sent and confirmed, in 0.3 and 1.1 seconds on this computer            |

This shows that the design holds together. **It doesn't show how GitHub itself behaves**, and no other browser was tried.

## Open before building

- Does GitHub accept 50 MB in one request, and refuse an outdated `sha` just as documented? It takes one test repository with made-up stories, and the owner's yes.
- Is the id kept on the device, as suggested, or in the story file?
- Is a token for each visit worth building at all before there is a server?

Each part that is built needs its accessibility plan, its entry in [the list of features](usage.md), and a line in the privacy text, since a story would leave the device for the first time.
