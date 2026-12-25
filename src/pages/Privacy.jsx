import Page from '../components/Page';
import { useSession } from '../session';
import { CARD } from '../styles';

const Section = ({ title, children }) => (
  <section>
    <h2 className="mb-2 text-lg font-semibold text-slate-900">{title}</h2>
    {children}
  </section>
);

const Privacy = () => {
  const { privacyNote, signIn } = useSession();
  return (
    <Page title="Privacy">
      <div className={`${CARD} space-y-6 text-slate-700 leading-relaxed`}>
        <Section title="When you check a resume">
          <p>{privacyNote}</p>
          <p className="mt-2">We never keep the file you upload. If you aren't signed in, we don't save anything from it.</p>
        </Section>
        {signIn.length > 0 && (
          <>
            <Section title="When you have an account">
              <p className="mb-2">We save:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>your name, email address and profile picture, from the service you sign in with</li>
                <li>the file name and text of each resume you check, its review, and your improved version</li>
                <li>a cookie that keeps you signed in, with the IP address and browser you used</li>
              </ul>
              <p className="mt-2">We don't sell this, show it to other visitors, or use it for advertising.</p>
            </Section>
            <Section title="Deleting your data">
              <p>
                You can delete any saved resume from My resumes, or everything at once from Account. It is removed from
                our database straight away. Our database provider may keep backups for a short time.
              </p>
            </Section>
          </>
        )}
        <Section title="Limits on use">
          <p>We briefly remember your IP address to limit how many resumes each visitor can check a day.</p>
        </Section>
      </div>
    </Page>
  );
};

export default Privacy;
