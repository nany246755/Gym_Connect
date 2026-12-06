import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, } from 'react-native';
import { useSocialTheme } from '@/hooks/use-social-theme';
import { getExerciseVideos, type ExerciseVideo, } from '@/services/youtube-service';

interface Props {
  exercise: string;
}

export function ExerciseVideoGuides({ exercise }: Props) {
const colors = useSocialTheme();  const styles = useMemo(
    () => createStyles(colors),
    [colors]
  );

  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const [videos, setVideos] =
    useState<ExerciseVideo[]>([]);

  const [error, setError] =
    useState<string | null>(null);

  const requestId = useRef(0);

  useEffect(() => {
    return () => {
      requestId.current += 1;
    };
  }, []);

  async function loadVideos() {
    if (!exercise.trim()) {
      Alert.alert(
        'Select an exercise',
        'Please select an exercise before viewing video guides.'
      );
      return;
    }

    const id = ++requestId.current;

    setVisible(true);
    setLoading(true);
    setError(null);
    setVideos([]);

    try {
      const results = await getExerciseVideos(exercise);

      if (id === requestId.current) {
        setVideos(results);
      }
    } catch (err) {
      if (id === requestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load exercise videos.'
        );
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
      }
    }
  }

  function closeModal() {
    requestId.current += 1;
    setVisible(false);
    setLoading(false);
  }

  async function openVideo(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Unable to open video',
        'Could not open YouTube. Please try again.'
      );
    }
  }

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [
          styles.guideButton,
          pressed && styles.pressed,
        ]}
        onPress={loadVideos}
        accessibilityRole="button"
        accessibilityLabel="Exercise video guides"
      >
        <View style={styles.youtubeIcon}>
          <Text style={styles.playIcon}>▶</Text>
        </View>

        <View style={styles.buttonContent}>
          <Text style={styles.buttonTitle}>
            Exercise video guides
          </Text>

          <Text style={styles.description}>
            Explore exercise tutorials on YouTube
          </Text>
        </View>

        <Text style={styles.arrow}>›</Text>
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.title}>
              {exercise} Guides
            </Text>

            <Text style={styles.description}>
              Exercise tutorials from YouTube
            </Text>

            {loading ? (
              <View style={styles.state}>
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                />

                <Text style={styles.description}>
                  Loading exercise videos...
                </Text>
              </View>
            ) : error ? (
              <View style={styles.state}>
                <Text style={styles.error}>
                  {error}
                </Text>

                <Pressable
                  style={styles.retryButton}
                  onPress={loadVideos}
                  accessibilityRole="button"
                >
                  <Text style={styles.retryText}>
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : videos.length === 0 ? (
              <View style={styles.state}>
                <Text style={styles.description}>
                  No videos found for this exercise.
                </Text>
              </View>
            ) : (
              <ScrollView
                style={styles.videoList}
                showsVerticalScrollIndicator={false}
              >
                {videos.map((video) => (
                  <Pressable
                    key={video.id}
                    style={styles.videoCard}
                    onPress={() => openVideo(video.videoUrl)}
                    accessibilityRole="button"
                    accessibilityLabel={`Watch ${video.title} on YouTube`}
                  >
                    {video.thumbnailUrl ? (
                      <Image
                        source={{
                          uri: video.thumbnailUrl,
                        }}
                        style={styles.thumbnail}
                        resizeMode="cover"
                      />
                    ) : null}

                    <View style={styles.videoContent}>
                      <Text
                        style={styles.videoTitle}
                        numberOfLines={3}
                      >
                        {video.title}
                      </Text>

                      <Text
                        style={styles.channel}
                        numberOfLines={1}
                      >
                        {video.channelTitle}
                      </Text>

                      <Text style={styles.watch}>
                        Watch on YouTube ↗
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <Text style={styles.attribution}>
              Video results provided by YouTube
            </Text>

            <Text style={styles.disclaimer}>
              Tutorials are for general guidance and do not
              replace qualified supervision.
            </Text>

            <Pressable
              style={styles.closeButton}
              onPress={closeModal}
              accessibilityRole="button"
            >
              <Text style={styles.closeText}>
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (
colors: ReturnType<typeof useSocialTheme>) => StyleSheet.create({
  container: {
    marginTop: 12,
  },

  guideButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundElement,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 13,
    padding: 14,
    gap: 12,
  },

  pressed: {
    opacity: 0.7,
  },

  youtubeIcon: {
    width: 42,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FF0000',
    justifyContent: 'center',
    alignItems: 'center',
  },

  playIcon: {
    color: '#FFFFFF',
    fontSize: 17,
  },

  buttonContent: {
    flex: 1,
  },

  buttonTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },

  description: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },

  arrow: {
    color: colors.textSecondary,
    fontSize: 25,
  },

  overlay: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center',
    padding: 22,
  },

  modal: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 20,
    padding: 18,
    maxHeight: '85%',
  },

  title: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '800',
  },

  state: {
    paddingVertical: 30,
    gap: 16,
    alignItems: 'center',
  },

  error: {
    color: colors.danger,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 21,
  },

  videoList: {
    flexGrow: 0,
    marginTop: 8,
  },

  videoCard: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 12,
    padding: 10,
    gap: 12,
  },

  thumbnail: {
    width: 105,
    height: 75,
    borderRadius: 8,
  },

  videoContent: {
    flex: 1,
  },

  videoTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },

  channel: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 5,
  },

  watch: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 7,
  },

  attribution: {
    color: colors.textSecondary,
    textAlign: 'center',
    fontSize: 11,
    marginTop: 16,
  },

  disclaimer: {
    color: colors.textSecondary,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },

  retryButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },

  retryText: {
    color: colors.onPrimary,
    fontWeight: '700',
  },

  closeButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },

  closeText: {
    color: colors.textSecondary,
    fontWeight: '700',
    fontSize: 14,
  },
});
