// BROWSE BIBLE flow — full-chapter reader with swipe navigation, verse selection, copy, BibleHub/interlinear links, and add-to-nuggets/memory actions.
import {Container, Toast} from 'react-bootstrap';
import {useParams, useNavigate} from 'react-router-dom';
import {useEffect, useState} from 'react';
import BiblePassage from './BiblePassage';
import Toolbar from './Toolbar';
import {Passage} from '../models/passage';
import {bibleService} from '../services/bible-service';
import {
    booksByNum,
    GUEST_USER,
    getMaxChapterByBook,
    getMaxVerse,
} from '../models/constants';
import {
    getUnformattedPassageTextNoVerseNumbers,
    getNextBook,
    openBibleHubLink,
    COPY_VERSE_RANGE,
    OPEN_IN_BIBLEHUB,
    ADD_TO_MEMORY_VERSES,
    OPEN_INTERLINEAR,
    openInterlinearLink,
    handleCopyVerseRange,
    ADD_TO_NUGGETS,
} from '../models/passage-utils';
import SwipeContainer from './SwipeContainer';
import {useAppSelector} from '../store/hooks';
import {useBiblePassages} from '../hooks/useBiblePassages';
import {getSavedTranslation, saveTranslation} from '../models/translation-pref';
import {faHighlighter, faEraser} from '@fortawesome/free-solid-svg-icons';
import {faShare} from '@fortawesome/free-solid-svg-icons';
import {useToast} from '../hooks/useToast';

const ReadBibleChapter = () => {
    const {translation, book, chapter, scrollToVerse} = useParams();
    const navigate = useNavigate();
    const [passage, setPassage] = useState<Passage | null>(null);
    const [currentTranslation, setCurrentTranslation] = useState(
        () => translation || getSavedTranslation()
    );
    const [showVerseModal, setShowVerseModal] = useState(false);
    const [addToMemoryMode, setAddToMemoryMode] = useState(false);
    const [addToNuggetsMode, setAddToNuggetsMode] = useState(false);
    const [copyMode, setCopyMode] = useState(false);
    const [bibleHubMode, setBibleHubMode] = useState(false);
    const [interLinearMode, setInterLinearMode] = useState(false);
    const [highlightedVerses, setHighlightedVerses] = useState<number[]>([]);
    const [isHighlightMode, setIsHighlightMode] = useState(false);
    const {showToast, toastProps, toastMessage} = useToast();

    const user = useAppSelector((state) => state.user.currentUser);
    const isGuestUser = user === GUEST_USER;

    // Use the useBiblePassages hook to get access to nuggets
    const {
        state: {allPassages},
    } = useBiblePassages();

    useEffect(() => {
        if (!translation || !book || !chapter) return;
        const bookId = Object.entries(booksByNum).find(
            ([_, name]) => name === book
        )?.[0];

        if (!bookId) {
            console.error('Could not find bookId for book:', book);
            return;
        }

        const newPassage: Passage = {
            passageId: 0,
            bookId: parseInt(bookId),
            bookName: book,
            translationId: translation,
            translationName: '',
            chapter: parseInt(chapter),
            startVerse: 1,
            endVerse: getMaxVerse(translation, book, parseInt(chapter)),
            verseText: '',
            frequencyDays: 0,
            last_viewed_str: '',
            last_viewed_num: 0,
            passageRefAppendLetter: '',
            verses: [],
            topics: [],
            explanation: '',
        };
        setPassage(newPassage);
    }, [translation, book, chapter]);

    // Effect to highlight nugget verses when highlight mode is enabled
    useEffect(() => {
        if (isHighlightMode && passage) {
            // Find all nuggets that match current book and chapter
            const matchingNuggets = allPassages.filter(
                (nugget) =>
                    nugget.bookId === passage.bookId && nugget.chapter === passage.chapter
            );

            // Get all verses that are part of nuggets
            const versesToHighlight = new Set<number>();
            matchingNuggets.forEach((nugget) => {
                for (let verse = nugget.startVerse; verse <= nugget.endVerse; verse++) {
                    versesToHighlight.add(verse);
                }
            });

            setHighlightedVerses(Array.from(versesToHighlight));
        } else {
            setHighlightedVerses([]);
        }
    }, [isHighlightMode, passage, allPassages]);

    const handleToolbarClick = (direction: string) => {
        if (!book || !chapter || !getMaxChapterByBook(book)) return;

        const currentChapter = parseInt(chapter);
        const maxChapter = getMaxChapterByBook(book);

        if (direction === 'RIGHT') {
            if (currentChapter < maxChapter) {
                // Move to next chapter in current book
                navigate(
                    `/readBibleChapter/${currentTranslation}/${book}/${
                        currentChapter + 1
                    }`
                );
            } else {
                // Move to first chapter of next book
                const nextBook = getNextBook(book, 'next');
                if (nextBook) {
                    navigate(`/readBibleChapter/${currentTranslation}/${nextBook}/1`);
                }
            }
        } else if (direction === 'LEFT') {
            if (currentChapter > 1) {
                // Move to previous chapter in current book
                navigate(
                    `/readBibleChapter/${currentTranslation}/${book}/${
                        currentChapter - 1
                    }`
                );
            } else {
                // Move to last chapter of previous book
                const previousBook = getNextBook(book, 'previous');
                const maxChapterForBook = getMaxChapterByBook(previousBook);
                if (previousBook && maxChapterForBook) {
                    navigate(
                        `/readBibleChapter/${currentTranslation}/${previousBook}/${maxChapterForBook}`
                    );
                }
            }
        }
    };

    const handleTranslationChange = (newTranslation: string) => {
        setCurrentTranslation(newTranslation);
        saveTranslation(newTranslation);
        if (passage) {
            setPassage({...passage, verses: [], translationId: newTranslation});
        }
    };

    const handleVerseSelection = async (startVerse: number, endVerse: number) => {
        if (!passage || !book) return;

        if (copyMode) {
            handleCopyVerseRange(startVerse, endVerse, passage).then(errorMsg => {
                if (!errorMsg) {
                    showToast({message: 'Passage copied to clipboard!', variant: 'success'});
                } else {
                    showToast({message: errorMsg, variant: 'error'});
                }
                setCopyMode(false);
            });
        } else if (bibleHubMode) {
            const bibleHubPassage = {
                ...passage,
                startVerse,
                endVerse,
            };
            openBibleHubLink(bibleHubPassage);
            setBibleHubMode(false);
        } else if (interLinearMode) {
            const interlinearPassage = {
                ...passage,
                startVerse,
                endVerse,
            };
            openInterlinearLink(interlinearPassage);
            setInterLinearMode(false);
        } else if (addToMemoryMode) {
            setAddToMemoryMode(false);
            // Don't allow guest users to add memory passages
            if (isGuestUser) {
                showToast({message: 'Guest users cannot add memory passages', variant: 'error'});
                return;
            }

            try {
                const passageId = await bibleService.addMemoryPassage(
                    user,
                    currentTranslation,
                    book,
                    passage.chapter,
                    startVerse,
                    endVerse
                );

                console.log('Added memory passage with ID:', passageId);

                if (passageId > 0) {
                    navigate('/practiceSetup');
                }
            } catch (error) {
                console.error('Error adding memory passage:', error);
            }
        } else if (addToNuggetsMode) {
            setAddToNuggetsMode(false);
            // Don't allow guest users to add nuggets
            if (isGuestUser) {
                showToast({message: 'Guest users cannot add nuggets', variant: 'error'});
                return;
            }

            try {
                const passageId = await bibleService.addNonMemoryPassage(
                    user,
                    currentTranslation,
                    book,
                    passage.chapter,
                    startVerse,
                    endVerse
                );

                console.log('Added non-memory passage with ID:', passageId);

                if (passageId > 0) {
                    navigate('/browseBible');
                }
            } catch (error) {
                console.error('Error adding non-memory passage:', error);
            }
        }
    };

    const handleSharePublicLink = async () => {
        if (!translation || !book || !chapter) return;

        // Get the base URL dynamically
        const baseUrl = window.location.origin;
        const basename = import.meta.env.DEV ? '' : '/nuggets';

        // Construct the public URL
        const publicUrl = scrollToVerse
            ? `${baseUrl}${basename}/read/${translation}/${book}/${chapter}/${scrollToVerse}`
            : `${baseUrl}${basename}/read/${translation}/${book}/${chapter}`;

        try {
            await navigator.clipboard.writeText(publicUrl);
            showToast({
                message: 'Public link copied to clipboard!',
                variant: 'success',
            });
        } catch (e) {
            console.error('Failed to copy public link:', e);
            showToast({
                message: `Error copying public link: ${
                    e?.message || e?.toString() || 'Unknown error'
                }`,
                variant: 'error',
            });
        }
    };

    // Create additional menus based on user status
    const getAdditionalMenus = () => {
        const menus = [
            {
                ...COPY_VERSE_RANGE,
                callbackFunction: () => {
                    setCopyMode(true);
                    setShowVerseModal(true);
                },
            },
            {
                ...OPEN_IN_BIBLEHUB,
                callbackFunction: () => {
                    setCopyMode(false);
                    setBibleHubMode(true);
                    setShowVerseModal(true);
                },
            },
            {
                ...OPEN_INTERLINEAR,
                callbackFunction: () => {
                    setCopyMode(false);
                    setInterLinearMode(true);
                    setShowVerseModal(true);
                },
            },
        ];

        // Only add "Add to Memory Verses" and "Add to Nuggets" for non-guest users
        if (!isGuestUser) {
            menus.push(
                {
                    ...ADD_TO_MEMORY_VERSES,
                    callbackFunction: () => {
                        setAddToMemoryMode(true);
                        setCopyMode(false);
                        setShowVerseModal(true);
                    },
                },
                {
                    ...ADD_TO_NUGGETS,
                    callbackFunction: () => {
                        setAddToNuggetsMode(true);
                        setCopyMode(false);
                        setShowVerseModal(true);
                    },
                }
            );
        }

        // Add highlight nuggets menu
        if (!isHighlightMode) {
            menus.push({
                itemLabel: 'Highlight Nuggets',
                icon: faHighlighter,
                callbackFunction: () => setIsHighlightMode(true),
            });
        } else {
            menus.push({
                itemLabel: 'Clear Highlight',
                icon: faEraser,
                callbackFunction: () => setIsHighlightMode(false),
            });
        }

        // Add share public link menu
        menus.push({
            itemLabel: 'Share Public Link',
            icon: faShare,
            callbackFunction: handleSharePublicLink,
        });

        return menus;
    };

    if (!passage || !translation || !book || !chapter) {
        console.log(
            `ReadBibleChapter - showing loading chapter - here are the values: translation: ${translation}, book: ${book}, chapter: ${chapter}, passage:`,
            passage
        );
        return (
            <Container>
                <div className="text-white text-center">
                    Loading chapter information...
                </div>
            </Container>
        );
    }

    return (
        <SwipeContainer
            onSwipeLeft={() => handleToolbarClick('RIGHT')}
            onSwipeRight={() => handleToolbarClick('LEFT')}
        >
            <Toolbar
                currentIndex={parseInt(chapter) - 1}
                totalCount={getMaxChapterByBook(book)}
                clickFunction={handleToolbarClick}
                translation={currentTranslation}
                onTranslationChange={handleTranslationChange}
                currentPassage={passage}
                getUnformattedText={getUnformattedPassageTextNoVerseNumbers}
                additionalMenus={getAdditionalMenus()}
            />
            <BiblePassage
                passage={passage}
                translation={currentTranslation}
                onVerseSelection={handleVerseSelection}
                showVerseModal={showVerseModal}
                scrollToVerse={scrollToVerse ? parseInt(scrollToVerse) : -1}
                highlightedVerses={highlightedVerses}
                onVerseModalClose={() => {
                    setAddToMemoryMode(false);
                    setAddToNuggetsMode(false);
                    setCopyMode(false);
                    setBibleHubMode(false);
                    setInterLinearMode(false);
                    setShowVerseModal(false);
                }}
            />

            <Toast
                {...toastProps}
            >
                <Toast.Body>{toastMessage}</Toast.Body>
            </Toast>
        </SwipeContainer>
    );
};

export default ReadBibleChapter;
