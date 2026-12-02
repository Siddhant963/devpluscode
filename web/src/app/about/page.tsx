export const metadata = { title: "About" };

// Facts below come only from the brief. Dates are intentionally omitted (not provided).
// TODO(admin CMS): move team and achievements to LeadershipTeam / Achievements collections.
const TEAM = [["Aman Singh", "Founder"], ["Siddhant Dubey", "Founder"], ["Aman Vishwakarma", "Co-founder"], ["Abhishek Prajapati", "Co-founder"]];
const HISTORY = [
  ["BrahmaX Hackathon", "Collaborated in BrahmaX Hackathon organized by CodeCraX at Global Institute of Technology, Jabalpur."],
  ["Hack SRIT", "Participated in organizing and supporting Hack SRIT at Shri Ram Group of Institutions, Jabalpur."],
  ["AI Workshop", "AI-focused workshop hosted by Divysom Puhan."],
  ["100 Days Coding Challenge", "Conducted by Aman Singh and Abhishek Prajapati to encourage consistency in programming and practical learning."],
  ["Career Guidance Workshop", "Conducted by Aman Vishwakarma, helping students understand career opportunities and professional growth."],
];

export default function About() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold">About Dev+ Code</h1>
      <p className="mt-4 text-muted">Started in 2022 at Shri Ram Group of Institutions, Jabalpur, Dev+ Code connects students and developers across India through workshops, hackathons and events.</p>
      <h2 className="mt-12 text-xl font-semibold">Leadership</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {TEAM.map(([n, r]) => <div key={n} className="card p-5"><div className="font-semibold">{n}</div><div className="text-sm text-accent">{r}</div></div>)}
      </div>
      <h2 className="mt-12 text-xl font-semibold">Our journey</h2>
      <ol className="mt-4 space-y-4 border-l border-border pl-6">
        {HISTORY.map(([t, d]) => <li key={t} className="relative"><span className="absolute -left-[31px] top-1.5 size-2.5 rounded-full bg-accent" /><div className="font-medium">{t}</div><p className="text-sm text-muted">{d}</p></li>)}
      </ol>
    </div>
  );
}
