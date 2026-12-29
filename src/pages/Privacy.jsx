import Page from '../components/Page';
import { useSession } from '../session';
import { CARD } from '../styles';

const Section = ({ title, children }) => (
  <section>
    <h2 className="mb-2 text-lg font-semibold">{title}</h2>
    {children}
  </section>
);

const Privacy = () => {
  const { privacyNote, signIn } = useSession();
  return (
    <Page title="Privacy">
      <div className={`${CARD} space-y-6 text-moss leading-relaxed`}>
        <Section title="When you check a resume">
          <p>{privacyNote}</p>
          <p className="mt-2">We never keep the file you upload. If you aren't signed in, we don't save anything from it.</p>
        </Section>
        {signIn.length > 0 && (
          <>
            <Section title="When you have an account">
              <p className="mb-2">We save:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>your name and email address, and your profile picture if you sign in with Google or GitHub</li>
                {signIn.includes('email') && (
                  <li>your password, if you chose one, scrambled so that we can't read it</li>
                )}
                <li>the file name and text of each resume you check, its review, and your improved version</li>
                <li>the applications you add, with their job ads, notes, dates and tailored resumes</li>
                <li>a cookie that keeps you signed in, with the IP address and browser you used</li>
              </ul>
              <p className="mt-2">When you match a resume to a job, its text and the job ad go to the same AI provider.</p>
              {signIn.includes('email') && (
                <p className="mt-2">
                  When you sign up with your email or reset your password, an email service receives your address to send you the link.
                </p>
              )}
              <p className="mt-2">We don't sell this, show it to other visitors, or use it for advertising.</p>
            </Section>
            <Section title="Deleting your data">
              <p>
                You can delete any saved resume or application, or everything at once from Account. It is removed from our
                database straight away. Deleting a resume keeps the tailored copies in your applications. Our database provider may keep backups for a short time.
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
