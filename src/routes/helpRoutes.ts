import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { USER_MANUAL_SECTIONS, type ManualSection } from '../config/userManual';

const router = Router();

// Manuál stojí na vestavěném obsahu (src/config/userManual.ts), aby
// hledání našlo každou funkci i bez článků v databázi. Publikované
// help články z DB se k odpovídajícím sekcím jen přidávají; výpadek
// DB manuál nesmí shodit.
router.get('/', async (req, res) => {
  const sections: ManualSection[] = USER_MANUAL_SECTIONS.map((section) => ({
    ...section,
    articles: [...section.articles],
  }));
  try {
    const articles = await prisma.article.findMany({
      where: { published: true, categoryName: { startsWith: 'help-' } },
    });
    for (const article of articles) {
      const sectionId = article.categoryName.replace(/^help-/, '');
      const section = sections.find((s) => s.id === sectionId);
      if (!section) continue;
      if (section.articles.some((a) => a.link === `/clanky/${article.slug}`)) continue;
      section.articles.push({
        id: article.id,
        title: article.title,
        link: `/clanky/${article.slug}`,
        type: 'text',
        summary: '',
        keywords: '',
      });
    }
  } catch (error) {
    console.error('Help articles from DB unavailable, serving built-in manual:', error);
  }
  res.json(sections);
});

export default router;
