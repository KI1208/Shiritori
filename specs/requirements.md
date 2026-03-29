# Requirements Document

## Introduction

Users can do shiritori on this web application. 


## Glossary

- **Shiritori**: Japanese word game where players say words that begin with the last syllable of the previous word.
- **Word**: A word used in the game. Is is limited to Japanese nouns. 
- **Initial word list**: A list of words that are allowed to use in the game.

## Requirements

### Requirement 1: Start game

**User Story:** User input a word then system check if it is valid word. If it is, system return a word which comply with shiritori rule. After that, system waits for user input again.

#### Acceptance Criteria

1. WHEN a user input a word, THE system SHALL check if it is a valid word.
2. WHEN a user input a valid word, THE system SHALL return a word which comply with shiritori rule.
3. WHEN system return a word, system also wait for user input again.

### Requirement 2: End game

**User Story:** When user input a word which is not complied with shiritori rule, the game ends.

#### Acceptance Criteria

1. When user input a word which is not complied with shiritori rule, THE system SHALL display that user lose and the game ends.
2. WHEN system cannot find a valid word, THE system SHALL display that system lose and the game ends.

### Requirement 3 Valid word

**User Story:** Valid words are Japanese nouns which are not used before. Valid words are stored in a list in advance. 

#### Acceptance Criteria

1. WHEN system return a word, the word is added to the list of used words.
2. WHEN system return a word, the word have to be in INITIAL WORD LIST.

### Requirement 4: Time Limit and Scoring

**User Story:** Users want a configurable time limit for answers and a score upon game over to make the game more challenging and rewarding.

#### Acceptance Criteria

1. A timer SHALL exist, configurable in 5-second increments (default 20 seconds) before the first turn.
2. The timer SHALL NOT start on the very first turn until the user begins typing.
3. During a turn, if a user submits an invalid word, the timer SHALL NOT reset, allowing multiple attempts within the remaining time.
4. If the timer expires, the game SHALL end.
5. When the game ends, the system SHALL display the player's score calculated by the number of successful round trips (往復).
6. The chat interface SHALL automatically scroll to the newest message.
