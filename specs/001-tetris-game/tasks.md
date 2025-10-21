# Tasks: 俄罗斯方块游戏

**Input**: Design documents from `/specs/001-tetris-game/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are OPTIONAL for this game implementation

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root (based on plan.md structure)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create main HTML structure in index.html
- [ ] T002 Create project directory structure (src/, assets/, tests/)
- [ ] T003 [P] Create main CSS file in assets/styles/main.css
- [ ] T004 [P] Create application entry point in main.js
- [ ] T005 [P] Create game constants in src/utils/constants.js

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 [P] Create Tetromino model class in src/models/tetromino.js
- [ ] T007 [P] Create GameBoard model class in src/models/board.js
- [ ] T008 [P] Create GameState model class in src/models/game-state.js
- [ ] T009 [P] Create ScoreSystem model class in src/models/score-system.js
- [ ] T010 [P] Create Canvas renderer service in src/services/renderer.js
- [ ] T011 [P] Create input handler service in src/services/input-handler.js
- [ ] T012 [P] Create storage service in src/services/storage.js
- [ ] T013 [P] Create utility helper functions in src/utils/helpers.js
- [ ] T014 Create core game engine in src/services/game-engine.js (depends on T006-T013)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - 基础游戏玩法 (Priority: P1) 🎯 MVP

**Goal**: 实现核心俄罗斯方块玩法：方块控制、旋转、行消除、分数计算

**Independent Test**: 启动游戏、控制方块移动旋转、填满一行触发消除、查看分数更新

### Implementation for User Story 1

- [ ] T015 [P] [US1] Implement tetromino shapes and rotation logic in src/models/tetromino.js
- [ ] T016 [P] [US1] Implement game board collision detection in src/models/board.js
- [ ] T017 [P] [US1] Implement line clearing logic in src/models/board.js
- [ ] T018 [US1] Implement basic game loop in src/services/game-engine.js (depends on T015-T017)
- [ ] T019 [US1] Implement tetromino movement controls in src/services/game-engine.js
- [ ] T020 [US1] Implement tetromino rotation in src/services/game-engine.js
- [ ] T021 [US1] Implement automatic dropping mechanism in src/services/game-engine.js
- [ ] T022 [US1] Implement score calculation in src/models/score-system.js
- [ ] T023 [P] [US1] Implement keyboard input mapping in src/services/input-handler.js
- [ ] T024 [P] [US1] Implement game board rendering in src/services/renderer.js
- [ ] T025 [P] [US1] Implement tetromino rendering in src/services/renderer.js
- [ ] T026 [US1] Connect input handler to game engine in main.js
- [ ] T027 [US1] Connect renderer to game loop in main.js

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - 游戏状态管理 (Priority: P2)

**Goal**: 实现游戏状态控制：开始、暂停、结束、重新开始功能

**Independent Test**: 点击开始/暂停按钮、查看分数显示、游戏结束检测

### Implementation for User Story 2

- [ ] T028 [P] [US2] Implement game state transitions in src/models/game-state.js
- [ ] T029 [P] [US2] Create menu view component in src/ui/menu-view.js
- [ ] T030 [P] [US2] Create HUD component for score display in src/ui/hud.js
- [ ] T031 [US2] Implement game over detection in src/services/game-engine.js
- [ ] T032 [US2] Implement pause/resume functionality in src/services/game-engine.js
- [ ] T033 [US2] Implement level progression system in src/models/score-system.js
- [ ] T034 [US2] Implement drop speed adjustment in src/services/game-engine.js
- [ ] T035 [P] [US2] Implement menu UI rendering in src/services/renderer.js
- [ ] T036 [P] [US2] Implement HUD rendering in src/services/renderer.js
- [ ] T037 [US2] Connect menu controls to game engine in main.js
- [ ] T038 [US2] Integrate state management with UI updates in main.js

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - 高级功能 (Priority: P3)

**Goal**: 实现增强游戏体验：下一方块预览、阴影提示、最高分记录

**Independent Test**: 观察下一方块预览区域、阴影提示显示、最高分记录更新

### Implementation for User Story 3

- [ ] T039 [P] [US3] Implement next tetromino preview in src/models/game-state.js
- [ ] T040 [P] [US3] Implement drop shadow calculation in src/models/tetromino.js
- [ ] T041 [P] [US3] Implement high score persistence in src/services/storage.js
- [ ] T042 [P] [US3] Create preview area rendering in src/services/renderer.js
- [ ] T043 [P] [US3] Implement shadow rendering in src/services/renderer.js
- [ ] T044 [P] [US3] Create high score display in src/ui/hud.js
- [ ] T045 [US3] Integrate preview system with game engine in src/services/game-engine.js
- [ ] T046 [US3] Integrate high score saving on game over in src/services/game-engine.js
- [ ] T047 [US3] Connect enhanced UI elements to main game loop in main.js

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T048 [P] Create line clear animation in src/utils/animations.js
- [ ] T049 [P] Implement game over animation in src/utils/animations.js
- [ ] T050 [P] Add visual feedback for tetromino placement in src/services/renderer.js
- [ ] T051 [P] Optimize rendering performance with dirty rectangle updates in src/services/renderer.js
- [ ] T052 [P] Add responsive design styles in assets/styles/main.css
- [ ] T053 [P] Implement error handling for localStorage in src/services/storage.js
- [ ] T054 [P] Add focus management for accessibility in src/services/input-handler.js
- [ ] T055 Run quickstart.md validation tests

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - May integrate with US1 but should be independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - May integrate with US1/US2 but should be independently testable

### Within Each User Story

- Models before services
- Services before UI components
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all models for User Story 1 together:
Task: "Implement tetromino shapes and rotation logic in src/models/tetromino.js"
Task: "Implement game board collision detection in src/models/board.js"
Task: "Implement line clearing logic in src/models/board.js"

# Launch all UI components together:
Task: "Implement keyboard input mapping in src/services/input-handler.js"
Task: "Implement game board rendering in src/services/renderer.js"
Task: "Implement tetromino rendering in src/services/renderer.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Focus on core functionality first, polish later
- Ensure 60fps performance throughout development
