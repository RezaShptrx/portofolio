import { PortfolioClient } from '@/components/PortfolioClient';
import { portfolioData } from '@/data/portfolio';
import { readCertificates, readProjects } from '@/lib/githubStorage';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [projects, certificates] = await Promise.all([
    readProjects(),
    readCertificates(),
  ]);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://rezashptrx.my.id';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        name: portfolioData.profile.name,
        url: siteUrl,
        email: portfolioData.profile.email,
        jobTitle: 'Fullstack Web Developer & UI/UX Designer',
        affiliation: {
          '@type': 'EducationalOrganization',
          name: 'SMK Negeri 12 Jakarta',
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Jakarta Utara',
          addressRegion: 'DKI Jakarta',
          addressCountry: 'ID',
        },
        sameAs: [portfolioData.profile.githubUrl],
      },
      {
        '@type': 'WebSite',
        name: portfolioData.profile.name,
        url: siteUrl,
        inLanguage: ['id-ID', 'en-US'],
      },
      {
        '@type': 'ItemList',
        name: 'Selected Projects',
        itemListElement: projects.map((project, index) => ({
          '@type': 'CreativeWork',
          position: index + 1,
          name: project.title,
          description: project.summary.id,
          url: project.liveUrl,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <PortfolioClient initialProjects={projects} initialCertificates={certificates} />
    </>
  );
}
