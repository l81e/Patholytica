# Patholytica

Static article-publishing site, served from this repo with GitHub Pages at https://patholytica.com (see CNAME). Plain HTML pages with inline CSS and JavaScript. Data and login run on Supabase.

## Main pages

| Page | What it is |
| --- | --- |
| index.html | Article scroller, the landing page (same content as dailyfeed.html) |
| dailyfeed.html | Article scroller, linked as dailyfeed.html?article=N |
| explore.html | Explore |
| home.html | Your space |
| login.html | Login |
| profile.html | Profile, linked as profile.html?username=NAME |
| article.html | Single article |
| create.html, Studio.html | Article editor and batch create |
| library.html, playlist.html | Libraries and playlists |
| my-article.html, my-articles.html | Your articles |
| space.html, tune.html, worldmap.html | Space, home variant, map |

## Folders

- css/: one stylesheet per page (pages that share the same content share the same files, e.g. index and dailyfeed).
- js/: the page scripts, named <page>-N.js in the order they load.
- assets/: images not used by any page.
- Root: all HTML pages (URLs stay the same), CNAME, and a few images that pages or test pages still load from the root.

## Other files

- test*.html: experiments and test pages. Not part of the live site, leave as they are.
- CNAME: custom domain.

## Deploy

Push to main. GitHub Pages publishes it.
