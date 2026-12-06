
import {
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  Pressable, Text, StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

import {
  createEquipmentFloorLayout,
  FLOOR_COLUMNS,
} from '@/logic/equipment-floor';

import type { Equipment } from '@/types/equipment';

// Compact height for one gym-floor row.
const CELL_HEIGHT = 134;

// Space between floor cells.
const GAP = 8;

// Padding inside the floor-plan frame.
const FLOOR_PADDING = 8;

type TileMode = 'floor' | 'regular';

type EquipmentFloorGridProps = {
  items: Equipment[];

  renderTile: (
    item: Equipment,
    mode: TileMode
  ) => ReactNode;
};

type EmptyCell = {
  row: number;
  column: number;
};

export default function EquipmentFloorGrid({
  items,
  renderTile,
}: EquipmentFloorGridProps) {
  const theme = useTheme();
  const [otherExpanded, setOtherExpanded] = useState(true);

  const [containerWidth, setContainerWidth] =
    useState(0);

  // Use saved Admin positions.
  const layout = useMemo(
    () => createEquipmentFloorLayout(items),
    [items]
  );

  // Find all cells not occupied by positioned equipment.
  const emptyCells = useMemo<EmptyCell[]>(() => {
    const occupiedCells = new Set<string>();

    for (const placedItem of layout.placed) {
      const {
        row,
        column,
        rowSpan,
        columnSpan,
      } = placedItem.position;

      for (
        let r = row;
        r < row + rowSpan;
        r++
      ) {
        for (
          let c = column;
          c < column + columnSpan;
          c++
        ) {
          occupiedCells.add(`${r}:${c}`);
        }
      }
    }

    const empty: EmptyCell[] = [];

    for (
      let row = 1;
      row <= layout.rowCount;
      row++
    ) {
      for (
        let column = 1;
        column <= FLOOR_COLUMNS;
        column++
      ) {
        if (
          !occupiedCells.has(
            `${row}:${column}`
          )
        ) {
          empty.push({
            row,
            column,
          });
        }
      }
    }

    return empty;
  }, [layout.placed, layout.rowCount]);

  // Group equipment with no assigned floor position.
  const unplacedZones = useMemo(() => {
    const groups = new Map<string, Equipment[]>();

    for (const item of layout.unplaced) {
      const group = groups.get(item.zone);

      if (group) {
        group.push(item);
      } else {
        groups.set(item.zone, [item]);
      }
    }

    return Array.from(
      groups,
      ([name, equipment]) => ({
        name,
        equipment,
      })
    );
  }, [layout.unplaced]);

  // Calculate four responsive column widths.
  const columnWidth =
    containerWidth > 0
      ? Math.max(
        0,
        (
          containerWidth -
          GAP * (FLOOR_COLUMNS - 1)
        ) / FLOOR_COLUMNS
      )
      : 0;

  // Compact height based on the last positioned row.
  const floorHeight =
    layout.rowCount * CELL_HEIGHT +
    Math.max(
      0,
      layout.rowCount - 1
    ) * GAP;

  function getCellCoordinates(
    row: number,
    column: number
  ) {
    return {
      left:
        (column - 1) *
        (columnWidth + GAP),

      top:
        (row - 1) *
        (CELL_HEIGHT + GAP),
    };
  }

  return (
    <View style={styles.container}>

      <View style={styles.section}>

        <View style={styles.sectionHeader}>
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.sportText }]}>Gym Floor</Text>

          {layout.placed.length > 0 && (
            <ThemedText
              type="small"
              themeColor="sportTextSecondary"
            >
              {FLOOR_COLUMNS} columns
            </ThemedText>
          )}
        </View>

        <View style={[styles.floorFrame, { backgroundColor: theme.sportSurface, borderColor: theme.sportBorder }]}>
          {layout.placed.length === 0 ? (
            <ThemedText type="small" themeColor="sportTextSecondary" style={styles.floorEmpty}>
              No floor positions have been configured for the equipment shown.
            </ThemedText>
          ) : (
            <View
              style={[
                styles.floorCanvas,
                {
                  height: floorHeight,
                },
              ]}
              onLayout={(event) => {
                const width =
                  event.nativeEvent.layout.width;

                if (
                  Math.abs(
                    width - containerWidth
                  ) > 0.5
                ) {
                  setContainerWidth(width);
                }
              }}
            >

              {/* Unoccupied cells */}
              {columnWidth > 0 &&
                emptyCells.map((cell) => {
                  const coordinates =
                    getCellCoordinates(
                      cell.row,
                      cell.column
                    );

                  return (
                    <View
                      key={`empty-${cell.row}-${cell.column}`}
                      pointerEvents="none"
                      style={[
                        styles.emptyCell,
                        coordinates,
                        {
                          width: columnWidth,
                          height: CELL_HEIGHT,
                          backgroundColor:
                            theme.sportBackground,
                          borderColor:
                            theme.sportBorder,
                        },
                      ]}
                    />
                  );
                })}

              {/* Positioned equipment */}
              {columnWidth > 0 &&
                layout.placed.map(
                  ({
                    equipment,
                    position,
                  }) => {
                    const coordinates =
                      getCellCoordinates(
                        position.row,
                        position.column
                      );

                    const width =
                      position.columnSpan *
                      columnWidth +
                      (
                        position.columnSpan - 1
                      ) * GAP;

                    const height =
                      position.rowSpan *
                      CELL_HEIGHT +
                      (
                        position.rowSpan - 1
                      ) * GAP;

                    return (
                      <View
                        key={equipment.id}
                        style={[
                          styles.positionedTile,
                          coordinates,
                          {
                            width,
                            height,
                          },
                        ]}
                      >
                        {renderTile(
                          equipment,
                          'floor'
                        )}
                      </View>
                    );
                  }
                )}
            </View>
          )}
        </View>
      </View>

      {/* Equipment without assigned floor positions */}
      {unplacedZones.length > 0 && (
        <View style={styles.section}>

          <Pressable accessibilityRole="button" accessibilityState={{ expanded: otherExpanded }} onPress={() => setOtherExpanded(v => !v)} style={styles.sectionHeader}>
            <Text style={[styles.heading, { color: theme.sportText }]}>Other Equipment ({layout.unplaced.length})</Text>
            <Text style={{ color: theme.sportText, fontSize: 20 }}>{otherExpanded ? '⌃' : '⌄'}</Text>
          </Pressable>
          {otherExpanded && <View style={styles.regularGrid}>
            {unplacedZones.flatMap(zone => zone.equipment).map(item => (
              <View key={item.id} style={styles.regularTile}>{renderTile(item, 'regular')}</View>
            ))}
          </View>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 21, fontWeight: '700' },
  container: {
    gap: 24,
  },

  section: {
    gap: 12,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  floorFrame: {
    width: '100%',
    padding: FLOOR_PADDING,
    borderWidth: 1,
    borderRadius: 16,
  },

  floorCanvas: {
    width: '100%',
    position: 'relative',
  },

  floorEmpty: {
    padding: FLOOR_PADDING,
  },

  emptyCell: {
    position: 'absolute',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
  },

  positionedTile: {
    position: 'absolute',
    zIndex: 1,
  },

  zoneSection: {
    gap: 12,
  },

  regularGrid: {
    gap: 10,
  },

  regularTile: {
    width: '100%',
  },
});
