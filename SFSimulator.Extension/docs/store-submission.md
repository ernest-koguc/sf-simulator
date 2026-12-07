# SF Lab store submission

## Upload files

Run `npm ci` and `npm run build:store` from the extension directory. Both packages use Manifest V3 and version `0.1`.

| Store | Package | Additional files |
| --- | --- | --- |
| Chrome Web Store | `build/store/zips/chromium.zip` | [`icon128.png`](../extension/icon128.png), the [Dungeon](store-assets/dungeons.png) and [Arena](store-assets/arena.png) screenshots, and a [small promo tile](store-assets/small-promo.png) |
| Firefox Add-ons (AMO) | `build/store/zips/firefox.zip` | `build/store/zips/firefox-source.zip` in the source-code upload field. The source archive includes build instructions. |

Use the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) and [Firefox Add-on Developer Hub](https://addons.mozilla.org/developers/). Select desktop Firefox. The Firefox package declares Gecko ID `sf-lab@sfsimulator.xyz`, Firefox 140.0 as its minimum version, and `websiteContent` for simulation inputs derived from game responses. Firefox presents that category during installation. SF Lab presents its own choice in the game tab before performing any game-response processing or sending simulation data. [Mozilla’s built-in consent documentation](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/).

The listing screenshots show the built extension with sample characters and simulation results.

Publish the [privacy policy](privacy-policy.md) at a publicly accessible HTTPS URL for Chrome’s privacy practices field. Paste the policy into AMO’s privacy policy field. Before submitting, verify the production API’s log retention and configured processors, and add the retention period and any additional recipients to the published policy. Select the add-on’s license in AMO and enter your publisher contact details in each dashboard. [Chrome privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [Mozilla submission guide](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/).

## Listing copy

**Name**  
SF Lab

**Summary**  
Track daily activities and estimate dungeon and arena win rates in Shakes & Fidget.

**Full description**

SF Lab adds a companion panel to the Shakes & Fidget browser game. Check your daily activities and estimate fight outcomes using your current character’s stats.

- **Dungeons** shows estimated win rates for available fights, experience rewards, and mushroom costs.
- **Arena** compares estimated win rates for current Arena opponents and other player profiles you view.
- **Dailies** shows the status of daily activities such as wheel spins, Arena fights, and daily tasks.

Open the browser game and choose how SF Lab uses your game data. The daily tracker processes game responses in your browser. If you enable online simulations, SF Lab sends the necessary combat stats and dungeon progress to sfsimulator.xyz. You can turn online simulations off in SF Lab Settings.

SF Lab is an unofficial companion tool. Shakes & Fidget is a trademark of Playa Games GmbH. SF Lab is independently developed.

**Listing fields**

| Field | Value |
| --- | --- |
| Language | English |
| Chrome category | Just for Fun |
| Firefox category | Games & Entertainment |
| Support website | [SF Lab Discord](https://discord.gg/AJtjtp9ZWR) |
| Website | [SF Simulator](https://sfsimulator.xyz/) |

## Chrome privacy practices

**Single purpose**  
SF Lab helps Shakes & Fidget players plan their in-game progression by showing daily activity status and estimating dungeon and arena fight outcomes in an overlay on the game page.

**Site access justification**  
SF Lab loads its overlay on `https://sfgame.net/` and `https://play.sfgame.net/`. It reads game responses within those tabs to show character progress and build fight simulation inputs. The content scripts also keep the game’s keyboard handlers from interrupting edits to SF Lab’s Height setting. The overlay JavaScript, stylesheet, and fonts are bundled and accessible only to these two origins.

**API permissions**  
The package declares zero privileged browser API permissions and zero additional `host_permissions`. Simulator requests use the game page’s normal HTTPS connection and the service’s CORS policy.

**Remote code**  
Select **No**. SF Lab ships its executable code, stylesheet, and fonts in the package. The simulator returns fight estimates as JSON. [Chrome Manifest V3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements).

**Data use**  
Declare **Website content** for game response data used by the overlay and the combat and progress data sent to SF Simulator. In the privacy policy, disclose that the simulator can retain inputs in diagnostic logs. The Chrome dashboard also requires the publisher’s Limited Use certification. [Chrome user-data guidance](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq).

## Reviewer test instructions

1. Install the package and open `https://play.sfgame.net/` in a regular browser window. The SF Lab panel opens to the game-data choice on first use.
2. Select **Use daily tracker**. Sign in with the reviewer test account and open **Dailies**. The Dailies tab becomes available after the game sends character information. Online simulations remain off.
3. Open **Settings** using the gear button and select **Enable simulations**. Open **Dungeons** to see win-rate estimates for the test character’s available dungeons.
4. Open Arena in the game and view the opponent profiles. Open **Arena** in SF Lab to see estimates. View another player profile to see it under **Other players**.
5. In **Settings**, select **Turn off simulations**. Dailies stays available and SF Lab stops sending new simulation requests.

Provide a dedicated game account with a character that has unlocked Dungeons and Arena. Enter its credentials only in Chrome’s private **Test instructions** tab and AMO’s private **Notes for Reviewers**. [Chrome test instructions](https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions), [Mozilla review requirements](https://extensionworkshop.com/documentation/publish/add-on-policies/).

For AMO reviewers, the bundled `@ng-icons/core` renderer uses `innerHTML` in its server-rendering branch. SF Lab registers its icons from the bundled Lucide library. The source archive includes the application and lockfile for reproducing the minified bundle.
