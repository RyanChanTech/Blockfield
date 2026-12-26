# Blockfield

An offline 3D block sandbox built with WebGL and plain JavaScript. Seeded 192 × 192 worlds include rolling hills, trees, dirt layers, and deep stone. Terrain is generated and rendered in chunks.

Play it on your browser here: https://ryanchantech.github.io/Blockfield/

## Run locally

Open `index.html` in a desktop browser with WebGL enabled. Choose a mode and click **Enter world** to capture the mouse.

On phones and tablets, Blockfield automatically switches to touch controls. The **Controls** setting on the start or pause screen lets you choose Automatic, Touch, or Keyboard & mouse.

Alternatively, if Python is installed, run this command in the project folder

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Then visit http://127.0.0.1:8000.

## Controls

| Input | Action |
| --- | --- |
| WASD | Move |
| Mouse | Look |
| Space | Jump |
| Hold left click | Break targeted block |
| Right click | Place selected block or eat selected meat |
| 1–9 or mouse wheel | Select hotbar slot |
| E | Open or close inventory and crafting |
| Esc | Release mouse and pause |

## Touch controls

- Drag the joystick to move and drag the world to look around.
- Hold **Break / Hit** to break blocks or interact with chickens.
- Tap **Jump** or **Place / Eat** to perform those actions.
- Tap a hotbar slot to select it.
- Tap **Inventory** for crafting and inventory management. Select a stack and use **Place one item** to split it.
- Tap **Pause / Save** to access world saves and control settings.

## Chickens and health

Chickens wander around the world. Aim at one and hold left click to hit it. Collect the dropped chicken meat automatically by walking nearby. Move the meat into your hotbar, select it, and right-click to eat. Each piece restores up to 4 health points (two hearts).

## Modes

- **Survival** starts with an empty inventory. Hold left click on a block until its cracks spread and it breaks. Walk within about two blocks of a drop to collect it automatically. Placing a block consumes one item. Falls over roughly three blocks can reduce health. On death, you respawn with full health and keep your inventory.
- **Creative** provides unlimited blocks and disables fall damage.

Changing modes from the pause menu starts a fresh world. The world extends down to Y = -24 and supports building up to Y = 80.

## Saving and loading

Press Esc to pause and find **Save & load worlds**. This panel is also visible on the start screen. Enter a name and click **Save world** to store the current world in your browser. Saving under an existing name replaces that save. Select a saved world and click **Load selected** to restore it, then resume play.

**Export file** downloads a portable JSON save. **Import file** restores one. Browser storage is specific to the browser and may vary when opening the game directly from a file, so exported files are useful for backups. Saving is manual.

Saves include the terrain seed, block edits, player position and health, inventory, dropped items, and chickens. **New world** generates a fresh seed.

## Crafting

Press E to open the inventory and its full 3×3 crafting grid. Click a recipe in the recipe book to arrange one batch of ingredients automatically, then click the result to craft it into your inventory. You can also arrange ingredients manually. Click a stack and then a slot to move or swap it. Right-click a slot with a stack selected to place one item there.

Available recipes include

| Result | Ingredients |
| --- | --- |
| 4 wood planks | 1 wood |
| 4 sticks | 2 planks vertically |
| Crafting table | 4 planks in a square |
| Pickaxe | 3 planks or stone across the top, 2 sticks below the center |
| Axe | 3 planks or stone in an L shape, 2 sticks for the handle |
| Shovel | 1 plank or stone above 2 sticks |
| Sword | 2 planks or stone above 1 stick |

Wooden and stone tools speed up breaking matching blocks while held in the selected hotbar slot. Swords also break leaves faster. The crafting table is a placeable block, and the full grid is always available from E.

The inventory has nine hotbar slots and 27 backpack slots. Survival stacks hold up to 64 items. Unused crafting ingredients return to the inventory when you close it, or drop nearby if it is full.
