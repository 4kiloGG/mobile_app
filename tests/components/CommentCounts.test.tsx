import React from 'react';
import { render } from '@testing-library/react-native';
import { ForumPostCard } from '@/components/composite/forum/ForumPostCard';
import { BlogPostCard } from '@/components/composite/blog/BlogPostCard';

jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: {
      primary: '#0a5d47',
      brandEmphasis: '#0d7a5f',
      surfaceElevated: '#fff',
      surfaceAlt: '#f5f5f5',
      shadowTint: '#000',
      borderSubtle: '#ddd',
      charcoal: '#111',
      textMuted: '#666',
      statusDraft: '#eab308',
    },
  }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ isAdmin: false }),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));

describe('post card comment counts', () => {
  it('renders comment_count on ForumPostCard', () => {
    const { getByText } = render(
      <ForumPostCard
        post={{
          id: 'p1',
          title: 'Forum Post',
          body_markdown: 'Hello world',
          category: 'general',
          images: [],
          tags: [],
          author_user_id: 'u1',
          author_name: 'Sara Ali',
          locked: false,
          comment_count: 7,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }}
      />
    );
    expect(getByText('7')).toBeTruthy();
    expect(getByText(/^Sara Ali · /)).toBeTruthy();
  });

  it('renders comment_count on BlogPostCard', () => {
    const { getByText } = render(
      <BlogPostCard
        post={{
          id: 'b1',
          slug: 'blog-post',
          title: 'Blog Post',
          summary: 'Summary',
          body_markdown: 'Body',
          images: [],
          tags: [],
          author_user_id: 'u1',
          status: 'published',
          comment_count: 12,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }}
      />
    );
    expect(getByText('12')).toBeTruthy();
  });
});
