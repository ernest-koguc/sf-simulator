# SF Lab privacy policy

SF Lab is an independently developed browser extension by Ernest Koguc for tracking daily activities and estimating fight outcomes in Shakes & Fidget. This policy covers the Chrome Web Store and Mozilla Add-ons versions of SF Lab.

## Game data in your browser

When you choose the daily tracker or enable simulations, SF Lab reads game command responses received by the Shakes & Fidget tab. It uses character and server details, game progress, and details of player profiles you view to display the character, daily activities, and simulation results. SF Lab processes this data in tab memory for the duration of the page session.

Your data-sharing choice and display preferences remain in IndexedDB for the game site. Display preferences include overlay position, size, opacity, and table layout. You can clear the saved preferences by clearing site data for `sfgame.net` and `play.sfgame.net` in your browser settings. This also clears other data those sites store in your browser.

## Online fight simulations

If you enable online simulations, SF Lab sends the inputs needed to calculate win rates over HTTPS to the SF Simulator service at `sfsimulator.xyz`. Requests can refresh automatically as your character, dungeon progress, or viewed opponents change.

- Dungeon requests include your character’s and companions’ combat stats, derived equipment and bonus values, and dungeon progress.
- Arena requests include your character’s and viewed opponents’ combat stats and derived equipment and bonus values. SF Lab uses temporary numbers to match returned win rates to opponents on your screen.

Player names, game account IDs, and raw game responses stay in the browser. The simulation request uses the fields listed above and temporary opponent references. The HTTPS connection exposes ordinary network information to the service, including your IP address and the requesting game site’s origin.

The SF Simulator service processes inputs to return fight estimates. Its operational logs can include request inputs and metadata such as the endpoint, response status, and timing for troubleshooting. The service uses Sentry to process server diagnostics, which can include those logs. The store versions of SF Lab ship with client-side diagnostic reporting disabled.

## Your choices and data use

Choose **Don't enable simulations** to use SF Lab with local processing only. You can turn online simulations on or off in **SF Lab → Settings → Online simulations**. Turning them off stops future simulation requests. You can also disable or remove the extension through your browser’s extension settings.

SF Lab uses game data solely to provide the features you choose and to operate and troubleshoot the simulation service. SF Lab’s use of user data adheres to the Chrome Web Store User Data Policy, including its Limited Use requirements.

For privacy questions or requests about your data, email Ernest Koguc at [ernestkoguc@gmail.com](mailto:ernestkoguc@gmail.com).
