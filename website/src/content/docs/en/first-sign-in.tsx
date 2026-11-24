import login from "@/assets/screenshots/login.webp";
import sourceSwitcher from "@/assets/screenshots/source-switcher.webp";
import topbar from "@/assets/screenshots/overview-topbar.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, GuideSummary, H2, Step, Steps, Ui } from "@/components/docs/primitives";

export default function FirstSignIn() {
  return (
    <>
      <GuideSummary
        purpose="Open the dashboard for the first time and make it show your own Wazuh alerts."
        prerequisites={[
          <>A running installation (see <DocLink to="installation">Installation</DocLink>).</>,
          <>The user name and password configured for the backend.</>,
          <>Network access to the dashboard address from your device.</>,
        ]}
        result={
          <>
            The Overview page with <Ui>Real alerts</Ui> selected, a green <Ui>LIVE</Ui> indicator, and a
            refresh time a few seconds old.
          </>
        }
      />

      <H2 id="certificate">Trust the certificate</H2>
      <p>
        In the container deployment the dashboard is served over HTTPS on port 8443, for example{" "}
        <code>https://&lt;manager-address&gt;:8443/</code>. If the certificate comes from an internal certificate
        authority, install that authority&apos;s root certificate on your device once. Clicking through a browser
        warning works for a test, but it teaches users to ignore warnings and some browser features, such as
        copying to the clipboard, need a trusted secure connection.
      </p>

      <H2 id="sign-in">Sign in</H2>
      <Steps>
        <Step title="Open the dashboard address">
          <p>
            A short animation plays before the form appears. It is skipped when your system is set to reduce
            motion.
          </p>
        </Step>
        <Step title="Enter the user name and password, then select Masuk (Sign in)">
          <Screenshot
            src={login}
            maxWidth={760}
            alt="SENTINEL sign-in card with Username and Password fields, a Tampilkan button to show the password, and the Masuk button."
            caption="The sign-in screen. Tampilkan shows the password while you type."
          />
          <p>Possible messages:</p>
          <ul>
            <li>
              <code>Invalid credentials</code>: the user name or password is wrong.
            </li>
            <li>
              <code>Terlalu banyak percobaan login. Coba lagi dalam 15 menit.</code> (Too many attempts, try again
              in 15 minutes): five failures from your address within 15 minutes.
            </li>
            <li>
              <code>Account terkunci. Coba lagi dalam N menit.</code> (Locked, try again in N minutes): ten failures
              from your address; the lock lasts one hour.
            </li>
          </ul>
        </Step>
        <Step title="Switch from demo data to your alerts">
          <p>
            A browser that has not used SENTINEL before opens in <strong>Demo data</strong>: twelve fixed example
            alerts, flagged by a <Ui>Demo</Ui> badge next to the page title. Open{" "}
            <Ui en="Data source">Sumber data</Ui> at the top of the sidebar and select <Ui>Real alerts</Ui>.
          </p>
          <Screenshot
            src={sourceSwitcher}
            alt="The data source menu open in the sidebar, with Real alerts and Demo data modes, and a source list containing all sources, the local manager, and four agents."
            caption="The data source menu. Under Sumber (Source) you can keep Semua sumber (all sources) or choose one agent."
          />
        </Step>
        <Step title="Check that data is live">
          <Screenshot
            src={topbar}
            alt="Top bar showing the Pantau > Overview breadcrumb, a green LIVE indicator, a refresh button reading 4 dtk lalu, the clock with WIB time zone, and the JAGAD AI button."
            caption="LIVE means the backend answers its health check. The refresh button shows how long ago data was loaded (dtk lalu = seconds ago)."
          />
          <p>
            The sidebar status block should read <Ui en="Backend online">Backend online</Ui> and{" "}
            <Ui en="Last event … ago">Event terakhir … lalu</Ui>. If it says{" "}
            <Ui en="No events in 24 hours">Tidak ada event dalam 24 jam</Ui>, Wazuh has not written a qualifying
            alert in the time range; see <DocLink to="troubleshooting" hash="empty-dashboard">Troubleshooting</DocLink>.
          </p>
        </Step>
      </Steps>

      <H2 id="session">Session length</H2>
      <p>
        A session lasts one hour and is not extended by activity. When it ends, the next request is refused and
        the dashboard returns to the sign-in screen. Your data source, agent scope, and preferences are kept in
        the browser and restored after you sign in again.
      </p>
      <Callout tone="note">
        Each browser keeps its own choice of data mode and preferences. A colleague opening the same URL on
        another device starts in Demo data until they switch.
      </Callout>

      <H2 id="next">Next steps</H2>
      <ul>
        <li><DocLink to="interface">Navigating the dashboard</DocLink>: the layout and keyboard shortcuts.</li>
        <li><DocLink to="settings">Settings</DocLink>: time zone, refresh interval, and time range.</li>
        <li><DocLink to="overview">Overview</DocLink>: what the start page shows.</li>
      </ul>
    </>
  );
}
