import { Dialog as PrimeDialog } from 'primereact/dialog';
import { Tag } from 'primereact/tag';

import { hasSlideDeck, SlideDeckViewer } from '@/components/lesson-slides';
import { isPptxSource, PptxPreview } from '@/components/pptx-preview';
import RichTextContent from '@/components/rich-text-content';
import { difficultyClassNames, statusClassNames } from './constants';
import type { Lesson } from './types';
import { formatDate, formatDifficulty } from './utils';

type LessonPreviewDialogProps = {
    lesson: Lesson | null;
    onOpenChange: (open: boolean) => void;
};

export function LessonPreviewDialog({
    lesson,
    onOpenChange,
}: LessonPreviewDialogProps) {
    return (
        <PrimeDialog
            className="w-[min(92vw,48rem)]"
            modal
            visible={Boolean(lesson)}
            onHide={() => onOpenChange(false)}
        >
            <div className="mb-4">
                <h2 className="text-lg font-semibold">{lesson?.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    {lesson?.subject ?? 'N/A'} / {lesson?.topic ?? 'N/A'}
                </p>
            </div>

            {lesson && (
                <div className="grid gap-4">
                    <div className="flex flex-wrap gap-2">
                        <Tag
                            className={
                                difficultyClassNames[lesson.difficulty_level]
                            }
                            value={formatDifficulty(lesson.difficulty_level)}
                        />
                        <Tag
                            className={
                                lesson.is_published
                                    ? statusClassNames.published
                                    : statusClassNames.draft
                            }
                            value={lesson.is_published ? 'Published' : 'Draft'}
                        />
                    </div>

                    {lesson.sections && lesson.sections.length > 0 ? (
                        <div className="grid max-h-[60vh] gap-4 overflow-y-auto pr-1">
                            {lesson.sections.map((section) => (
                                <div
                                    key={section.id}
                                    className="rounded-lg border bg-muted/30 p-4"
                                >
                                    <h3 className="mb-3 text-base font-semibold">
                                        {section.title}
                                    </h3>
                                    {section.content_type === 'slides' ||
                                    hasSlideDeck(section.content) ? (
                                        <SlideDeckViewer
                                            html={section.content}
                                        />
                                    ) : section.content ? (
                                        <RichTextContent
                                            html={section.content}
                                            className="text-sm leading-6"
                                        />
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            No lesson content has been added
                                            yet.
                                        </p>
                                    )}
                                    {section.media.length > 0 && (
                                        <div className="mt-4 grid gap-3">
                                            {section.media.map((media) => (
                                                <div key={media.id}>
                                                    {media.type === 'slides' &&
                                                    isPptxSource(media.url) ? (
                                                        <PptxPreview
                                                            src={media.url}
                                                            title={
                                                                media.caption ??
                                                                'Lesson presentation'
                                                            }
                                                        />
                                                    ) : (
                                                        <a
                                                            href={media.url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-sm text-primary underline-offset-4 hover:underline"
                                                        >
                                                            Open{' '}
                                                            {media.caption ??
                                                                'lesson resource'}
                                                        </a>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-lg border bg-muted/30 p-4 text-sm leading-6">
                            {lesson.content ? (
                                <RichTextContent html={lesson.content} />
                            ) : (
                                'No lesson content has been added yet.'
                            )}
                        </div>
                    )}

                    <p className="text-sm text-muted-foreground">
                        Last updated {formatDate(lesson.updated_at)}
                    </p>
                </div>
            )}
        </PrimeDialog>
    );
}
