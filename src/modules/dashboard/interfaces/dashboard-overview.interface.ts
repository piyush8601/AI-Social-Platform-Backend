import { Posts } from "src/database/models/post.entity";


export type DashboardActivityType =
    | 'APPROVED'
    | 'REJECTED'
    | 'SCHEDULED'
    | 'PUBLISHED'
    | 'FAILED';

export interface DashboardActivity {
    id: string;
    type: DashboardActivityType;
    postId: string;
    topic: string;
    businessName: string;
    createdAt: string;
    message?: string;
}

export interface DashboardOverview {
    stats: {
        totalPosts: number;
        draftPosts: number;
        pendingApprovals: number;
        scheduledPosts: number;
        publishedPosts: number;
        failedPublishingJobs: number;
    };
    recentPosts: Array<Omit<Posts, 'business'> & { businessName: string }>;
    recentActivity: DashboardActivity[];
}
