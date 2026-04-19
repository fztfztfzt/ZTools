## ADDED Requirements

### Requirement: User can create a new folder

The system SHALL allow the user to create a new empty folder in the super panel pinned grid via right-click context menu.

#### Scenario: Create folder from context menu on empty area

- **WHEN** the user right-clicks on an empty area of the pinned grid
- **THEN** the context menu SHALL include a "新建文件夹" option
- **WHEN** the user selects "新建文件夹"
- **THEN** a new folder with default name "新建文件夹" SHALL be appended to the pinned list
- **THEN** the folder name SHALL immediately enter inline edit mode for renaming

#### Scenario: Create folder from context menu on existing item

- **WHEN** the user right-clicks on an existing pinned item (non-folder)
- **THEN** the context menu SHALL include a "新建文件夹" option
- **WHEN** the user selects "新建文件夹"
- **THEN** a new folder SHALL be appended to the pinned list

#### Scenario: New folder has unique ID

- **WHEN** a new folder is created
- **THEN** the folder SHALL have a unique `id` string and `isFolder: true`
- **THEN** the folder's `items` array SHALL be empty

### Requirement: User can rename a folder

The system SHALL allow the user to rename a folder via right-click context menu or by triggering inline edit.

#### Scenario: Rename folder from root grid via context menu

- **WHEN** the user right-clicks on a folder in the root pinned grid
- **THEN** the context menu SHALL include a "重命名" option
- **WHEN** the user selects "重命名"
- **THEN** the folder name label SHALL become an inline text input pre-filled with the current name
- **THEN** the input SHALL be focused and text selected

#### Scenario: Confirm rename by pressing Enter

- **WHEN** the user is editing a folder name inline and presses Enter
- **THEN** the folder name SHALL be updated to the trimmed input value
- **THEN** the inline edit mode SHALL exit
- **THEN** the pinned list SHALL be persisted

#### Scenario: Confirm rename by blur

- **WHEN** the user is editing a folder name inline and the input loses focus
- **THEN** the folder name SHALL be updated if the value is non-empty

#### Scenario: Cancel rename with empty input

- **WHEN** the user clears the input and presses Enter or blurs
- **THEN** the folder name SHALL remain unchanged

### Requirement: User can drag items into a folder

The system SHALL allow the user to drag a pinned item (file, app, plugin command) from the root grid into an existing folder.

#### Scenario: Drag item onto folder in root grid

- **WHEN** the user drags a non-folder item and hovers over a folder in the root grid
- **THEN** the folder SHALL visually highlight (scale up + border) indicating it is a drop target
- **WHEN** the user releases the drag on the highlighted folder
- **THEN** the item SHALL be removed from the root list and appended to the folder's `items` array
- **THEN** the pinned list SHALL be persisted

#### Scenario: Drag folder onto folder is not allowed

- **WHEN** the user drags a folder and hovers over another folder
- **THEN** the target folder SHALL NOT highlight as a drop target (nesting not supported)

### Requirement: User can open a folder via navigation

The system SHALL navigate into a folder view when the user clicks on a folder, replacing the root grid content.

#### Scenario: Click folder to enter folder view

- **WHEN** the user clicks on a folder in the root pinned grid
- **THEN** the root grid SHALL be replaced with the folder's content grid
- **THEN** a header SHALL display the folder name and a back button (← arrow)
- **THEN** the 3-column grid layout SHALL be maintained for the folder's items

#### Scenario: Folder view shows empty state

- **WHEN** the user opens a folder that contains no items
- **THEN** the folder view SHALL display an empty state message (e.g., "拖拽项目到此文件夹")

### Requirement: User can navigate back from folder view

The system SHALL provide a way to return to the root pinned grid from the folder view.

#### Scenario: Click back button to return

- **WHEN** the user is in a folder view and clicks the back button (←)
- **THEN** the view SHALL navigate back to the root pinned grid
- **THEN** the selected index SHALL reset

#### Scenario: Press Escape to go back

- **WHEN** the user is in a folder view and presses Escape
- **THEN** the view SHALL navigate back to the root pinned grid

#### Scenario: Panel re-show resets to root

- **WHEN** the super panel is hidden and re-shown
- **THEN** the view SHALL always start at the root pinned grid (navigation stack reset)

### Requirement: User can move items out of a folder

The system SHALL allow the user to remove an item from a folder back to the root level.

#### Scenario: Move out via context menu in folder view

- **WHEN** the user is in a folder view and right-clicks an item
- **THEN** the context menu SHALL include "移出文件夹" option
- **WHEN** the user selects "移出文件夹"
- **THEN** the item SHALL be removed from the folder's `items` array
- **THEN** the item SHALL be appended to the root pinned list
- **THEN** the pinned list SHALL be persisted

### Requirement: User can delete or ungroup a folder

The system SHALL allow the user to delete an empty folder or ungroup (dissolve) a folder with items.

#### Scenario: Delete empty folder via context menu

- **WHEN** the user right-clicks on an empty folder and selects "删除文件夹"
- **THEN** the folder SHALL be removed from the pinned list
- **THEN** the pinned list SHALL be persisted

#### Scenario: Ungroup folder via context menu

- **WHEN** the user right-clicks on a folder with items and selects "解散文件夹"
- **THEN** all items in the folder SHALL be moved to the root pinned list at the folder's position
- **THEN** the folder SHALL be removed
- **THEN** the pinned list SHALL be persisted

### Requirement: Empty folders are preserved

The system SHALL NOT automatically dissolve folders that contain 0 or 1 items.

#### Scenario: Empty folder persists

- **WHEN** a folder has 0 items after a drag-out operation
- **THEN** the folder SHALL remain in the pinned list and NOT be auto-dissolved

#### Scenario: Single-item folder persists

- **WHEN** a folder has exactly 1 item
- **THEN** the folder SHALL remain in the pinned list and NOT be auto-dissolved

### Requirement: Drag reordering within folder view

The system SHALL support drag-to-reorder items within the folder view.

#### Scenario: Reorder items inside folder

- **WHEN** the user is in a folder view and drags an item to a new position
- **THEN** the item order within `folder.items` SHALL be updated
- **THEN** the pinned list SHALL be persisted
