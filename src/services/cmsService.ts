import { PagesCms } from './cms/pages';
import { ContentCms } from './cms/content';
import { WikiCms } from './cms/wiki';
import { LegalGuidesCms } from './cms/legalGuides';
import { VideosCms } from './cms/videos';
import { QuizzesCms } from './cms/quizzes';
import { MementoCms } from './cms/memento';

// Veřejné API beze změny: statické metody modulů podle domén složené do jedné třídy.
function composeStatics<T extends object>(target: T, ...sources: object[]): T {
  for (const source of sources) {
    const descriptors = Object.getOwnPropertyDescriptors(source);
    delete (descriptors as any).length;
    delete (descriptors as any).name;
    delete (descriptors as any).prototype;
    Object.defineProperties(target, descriptors);
  }
  return target;
}

export const CmsService = composeStatics(
  PagesCms, ContentCms, WikiCms, LegalGuidesCms, VideosCms, QuizzesCms, MementoCms,
) as typeof PagesCms & typeof ContentCms & typeof WikiCms & typeof LegalGuidesCms &
  typeof VideosCms & typeof QuizzesCms & typeof MementoCms;
