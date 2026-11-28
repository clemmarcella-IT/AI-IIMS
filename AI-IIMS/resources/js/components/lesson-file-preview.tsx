import { useEffect, useState } from 'react';

import RichTextContent from '@/components/rich-text-content';

export const getLessonFileExtension = (source: string) => {
    const path = source.split(/[?#]/, 1)[0].replace(/\\/g, '/');
    const fileName = path.slice(path.lastIndexOf('/') + 1);
    const dotIndex = fileName.lastIndexOf('.');

    return dotIndex >= 0 ? fileName.slice(dotIndex + 1).toLowerCase() : null;
};

export const isLessonFilePreviewable = (source: string) =>
    ['pdf', 'docx', 'html', 'htm'].includes(
        getLessonFileExtension(source) ?? '',
    );

export function LessonFilePreview({
    src,
    title,
    fileName,
}: {
    src: string;
    title: string;
    fileName?: string;
}) {
    const extension = getLessonFileExtension(fileName || src);

    if (extension === 'pdf') {
        return (
            <iframe
                src={src}
                title={title}
                className="aspect-video min-h-80 w-full rounded-md border bg-white"
            />
        );
    }

    if (extension === 'html' || extension === 'htm') {
        return (
            <iframe
                src={src}
                title={title}
                sandbox="allow-scripts"
                className="h-[65vh] min-h-96 w-full rounded-md border bg-white"
            />
        );
    }

    if (extension === 'docx') {
        return <DocxPreview src={src} title={title} />;
    }

    return null;
}

function DocxPreview({ src, title }: { src: string; title: string }) {
    const [state, setState] = useState<
        | { src: string; status: 'loading' }
        | { src: string; status: 'ready'; html: string }
        | { src: string; status: 'error'; message: string }
    >({ src, status: 'loading' });

    useEffect(() => {
        let isActive = true;
        const controller = new AbortController();

        const loadDocument = async () => {
            try {
                const response = await fetch(src, {
                    credentials: 'same-origin',
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`Download failed (${response.status}).`);
                }

                const arrayBuffer = await response.arrayBuffer();
                const { convertToHtml } = await import('mammoth');
                const result = await convertToHtml({ arrayBuffer });

                if (!result.value.trim()) {
                    throw new Error(
                        'The document contains no readable content.',
                    );
                }

                if (isActive) {
                    setState({ src, status: 'ready', html: result.value });
                }
            } catch (error) {
                if (isActive && !controller.signal.aborted) {
                    setState({
                        src,
                        status: 'error',
                        message:
                            error instanceof Error
                                ? error.message
                                : 'The document could not be previewed.',
                    });
                }
            }
        };

        void loadDocument();

        return () => {
            isActive = false;
            controller.abort();
        };
    }, [src]);

    const visibleState =
        state.src === src ? state : { src, status: 'loading' as const };

    return (
        <div
            className="max-h-[65vh] overflow-auto rounded-md border bg-background p-4"
            aria-label={`${title} preview`}
        >
            {visibleState.status === 'loading' && (
                <p role="status" className="text-sm text-muted-foreground">
                    Loading Word document preview…
                </p>
            )}
            {visibleState.status === 'error' && (
                <p role="alert" className="text-sm text-destructive">
                    Preview unavailable: {visibleState.message}
                </p>
            )}
            {visibleState.status === 'ready' && (
                <RichTextContent html={visibleState.html} />
            )}
        </div>
    );
}
