import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { AuthenticatedAppShell } from './components/layout/AppShell';
import { SITE_URL, USER_ROLES } from './utils/constants';

// Page imports
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';
import ClientDashboard from './pages/ClientDashboard';
import FreelancerDashboard from './pages/FreelancerDashboard';
import NotFound from './pages/NotFound';
import Loading from './components/common/Loading';

const ProfessionalProfile = lazy(() => import('./pages/ProfessionalProfile'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const SupportJarPage = lazy(() => import('./pages/SupportJarPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminTasks = lazy(() => import('./pages/AdminTasks'));
const AdminUsers = lazy(() => import('./pages/AdminUsers'));
const AdminAnalytics = lazy(() => import('./pages/AdminAnalytics'));
const ProfileOnboarding = lazy(() => import('./pages/ProfileOnboarding'));
const PublicProfile = lazy(() => import('./pages/PublicProfile'));
const TeamsPage = lazy(() => import('./pages/TeamsPage'));
const TeamDetailPage = lazy(() => import('./pages/TeamDetailPage'));
const TeamSettingsPage = lazy(() => import('./pages/TeamSettingsPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const ProjectSettingsPage = lazy(() => import('./pages/ProjectSettingsPage'));
const ContributionsPage = lazy(() => import('./pages/ContributionsPage'));
const ShowcaseEditorPage = lazy(() => import('./pages/ShowcaseEditorPage'));
const PublicShowcasePage = lazy(() => import('./pages/PublicShowcasePage'));
const PeoplePage = lazy(() => import('./pages/PeoplePage'));
const CollaborationPage = lazy(() => import('./pages/CollaborationPage'));
const HackathonsPage = lazy(() => import('./pages/HackathonsPage'));
const HackathonDetailPage = lazy(() => import('./pages/HackathonDetailPage'));
const OpportunitiesPage = lazy(() => import('./pages/OpportunitiesPage'));
const OpportunityDetailPage = lazy(() => import('./pages/OpportunityDetailPage'));
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage'));
const OrganizationPage = lazy(() => import('./pages/OrganizationPage'));
const OrganizationWorkspacePage = lazy(() => import('./pages/OrganizationWorkspacePage'));
const OrganizationInvitationsPage = lazy(() => import('./pages/OrganizationInvitationsPage'));
const TaskWorkspacePage = lazy(() => import('./pages/TaskWorkspacePage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));

const PUBLIC_METADATA = {
    '/': { title: 'TaskNexus | Find your people. Build something that matters.', description: 'Find collaborators, build with teams, show evidence of your work, and discover internships, entry-level roles, and hackathons on TaskNexus.' },
    '/login': { title: 'Login | TaskNexus', description: 'Sign in to your TaskNexus workspace.' },
    '/register': { title: 'Create Account | TaskNexus', description: 'Create a TaskNexus client or freelancer account.' },
    '/services': { title: 'Services | TaskNexus', description: 'Explore the services currently available through TaskNexus.' },
    '/blog': { title: 'Blog | TaskNexus', description: 'Practical notes on better work, delivery, and collaboration.' },
    '/support-jar': { title: 'Support Jar | TaskNexus', description: 'Support the ongoing development of TaskNexus.' },
    '/admin/login': { title: 'Admin Login | TaskNexus', description: 'Restricted TaskNexus administrator access.', noindex: true },
};

const RouteMetadata = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        const isShowcaseEditor = /^\/teams\/[a-z0-9-]+\/projects\/[a-z0-9-]+\/showcase$/i.test(pathname);
        const isPrivate = /^(\/client|\/freelancer|\/admin|\/profile|\/tasks|\/notifications)(\/|$)/.test(pathname)
            || pathname === '/teams' || pathname === '/projects' || pathname === '/contributions' || pathname === '/people' || pathname === '/collaboration' || pathname === '/applications' || pathname === '/organization-invitations'
            || /^\/organizations\/[a-z0-9-]+\/workspace$/i.test(pathname)
            || /\/settings$/.test(pathname) || isShowcaseEditor;
        const isPublicProfile = /^\/u\/[a-z0-9_-]+$/i.test(pathname);
        const isPublicTeam = /^\/teams\/[a-z0-9-]+$/i.test(pathname);
        const isPublicProject = /^\/teams\/[a-z0-9-]+\/projects\/[a-z0-9-]+$/i.test(pathname);
        const isPublicShowcase = /^\/showcase\/[a-z0-9-]+\/[a-z0-9-]+$/i.test(pathname);
        const isHackathonDetail = /^\/hackathons\/[a-z0-9-]+$/i.test(pathname);
        const isOpportunityDetail = /^\/opportunities\/[a-z0-9-]+$/i.test(pathname);
        const isOrganizationDetail = /^\/organizations\/[a-z0-9-]+$/i.test(pathname);
        const metadata = PUBLIC_METADATA[pathname] || (isShowcaseEditor ? {
            title: 'Showcase Editor | TaskNexus',
            description: 'Manage the private publication workspace for a TaskNexus project.',
            noindex: true,
        } : pathname === '/opportunities' ? {
            title: 'Internships and Entry-Level Jobs | TaskNexus',
            description: 'Discover structured internships and entry-level Opportunities with transparent eligibility guidance.',
        } : isOpportunityDetail ? {
            title: 'Opportunity | TaskNexus', description: 'Review an internship or entry-level Opportunity and its published requirements.',
        } : isOrganizationDetail ? {
            title: 'Organization | TaskNexus', description: 'View a public Organization profile and its open Opportunities.',
        } : pathname === '/hackathons' ? {
            title: 'Hackathons | TaskNexus',
            description: 'Discover Hackathons, form Teams, and prepare evidence-backed submissions.',
        } : isHackathonDetail ? {
            title: 'Hackathon | TaskNexus',
            description: 'Hackathon details, Team formation, and submission workspace.',
        } : isPublicProfile ? {
            title: 'Developer Profile | TaskNexus',
            description: 'A public TaskNexus professional profile.',
        } : isPublicShowcase ? {
            title: 'Project Showcase | TaskNexus',
            description: 'An evidence-backed TaskNexus project showcase.',
        } : isPublicProject ? {
            title: 'Project | TaskNexus',
            description: 'View a TaskNexus Team project.',
        } : isPublicTeam ? {
            title: 'Team | TaskNexus',
            description: 'View a public collaboration team on TaskNexus.',
        } : {
            title: isPrivate ? 'Workspace | TaskNexus' : 'Page Not Found | TaskNexus',
            description: 'TaskNexus workspace.',
            noindex: true,
        });

        document.title = metadata.title;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pathname === '/' ? '#0c0e14' : '#010102');
        const description = document.querySelector('meta[name="description"]');
        const robots = document.querySelector('meta[name="robots"]');
        const canonical = document.querySelector('link[rel="canonical"]');
        if (description) description.setAttribute('content', metadata.description);
        if (robots) robots.setAttribute('content', metadata.noindex || isPrivate ? 'noindex, nofollow' : 'index, follow');
        if (canonical) canonical.setAttribute('href', `${SITE_URL}${pathname === '/' ? '/' : pathname}`);
        const socialValues = {
            'meta[property="og:title"]': metadata.title,
            'meta[property="og:description"]': metadata.description,
            'meta[property="og:url"]': `${SITE_URL}${pathname === '/' ? '/' : pathname}`,
            'meta[name="twitter:title"]': metadata.title,
            'meta[name="twitter:description"]': metadata.description,
        };
        Object.entries(socialValues).forEach(([selector, content]) => {
            document.querySelector(selector)?.setAttribute('content', content);
        });
    }, [pathname]);

    return null;
};

/**
 * Main App Component
 */
function App() {
    return (
        <AuthProvider>
            <Router>
                <div className="shell">
                    <RouteMetadata />
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            duration: 4000,
                            style: {
                                background: '#141516',
                                color: '#f7f8f8',
                                border: '1px solid #34343a',
                                borderRadius: '8px',
                                boxShadow: 'none',
                            },
                            success: {
                                iconTheme: {
                                    primary: '#10b981',
                                    secondary: '#141516',
                                },
                            },
                            error: {
                                iconTheme: {
                                    primary: '#ef4444',
                                    secondary: '#141516',
                                },
                            },
                        }}
                    />

                    <Suspense fallback={<Loading fullScreen={true} text="Loading workspace..." />}>
                        <AppRoutes />
                    </Suspense>
                </div>
            </Router>
        </AuthProvider>
    );
}

/**
 * Application Routes
 */
function ShellRoute() {
    const { isAuthenticated } = useAuth();
    const content = (
        <Suspense fallback={<Loading text="Loading workspace..." />}>
            <Outlet />
        </Suspense>
    );
    return isAuthenticated ? <AuthenticatedAppShell>{content}</AuthenticatedAppShell> : content;
}

function AppRoutes() {
    const { isAuthenticated, user, loading } = useAuth();

    if (loading) {
        return <Loading fullScreen={true} text="Checking your session..." />;
    }

    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={
                isAuthenticated ? <Navigate to={getDashboardRoute(user?.role)} /> : <LandingPage />
            } />
            <Route path="/login" element={
                isAuthenticated ? <Navigate to={getDashboardRoute(user?.role)} /> : <Login />
            } />
            <Route path="/register" element={
                isAuthenticated ? <Navigate to={getDashboardRoute(user?.role)} /> : <Register />
            } />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/support-jar" element={<SupportJarPage />} />
            <Route path="/u/:username" element={<PublicProfile />} />
            <Route path="/showcase/:teamSlug/:projectSlug" element={<PublicShowcasePage />} />
            <Route path="/admin/login" element={
                isAuthenticated && user?.role === 'admin' ? <Navigate to="/admin/dashboard" /> : <AdminLogin />
            } />

            <Route element={<ShellRoute />}>
                <Route path="/teams/:slug" element={<TeamDetailPage />} />
                <Route path="/teams/:teamSlug/projects/:projectSlug" element={<ProjectDetailPage />} />
                <Route path="/hackathons" element={<HackathonsPage />} />
                <Route path="/hackathons/:slug" element={<HackathonDetailPage />} />
                <Route path="/opportunities" element={<OpportunitiesPage />} />
                <Route path="/opportunities/:slug" element={<OpportunityDetailPage />} />
                <Route path="/organizations/:slug" element={<OrganizationPage />} />
                {/* Client Routes */}
                <Route path="/client/dashboard" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT]}>
                        <ClientDashboard />
                    </ProtectedRoute>
                } />
                <Route path="/client/profile" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT]}>
                        <Navigate to="/profile" replace />
                    </ProtectedRoute>
                } />

                {/* Freelancer Routes */}
                <Route path="/freelancer/dashboard" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.FREELANCER]}>
                        <FreelancerDashboard />
                    </ProtectedRoute>
                } />
                <Route path="/freelancer/profile" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.FREELANCER]}>
                        <Navigate to="/profile" replace />
                    </ProtectedRoute>
                } />

                <Route path="/profile" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <ProfessionalProfile />
                    </ProtectedRoute>
                } />
                <Route path="/profile/onboarding" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER]}>
                        <ProfileOnboarding />
                    </ProtectedRoute>
                } />
                <Route path="/tasks/:taskId" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <TaskWorkspacePage />
                    </ProtectedRoute>
                } />
                <Route path="/notifications" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <NotificationsPage />
                    </ProtectedRoute>
                } />
                <Route path="/teams" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <TeamsPage />
                    </ProtectedRoute>
                } />
                <Route path="/teams/:slug/settings" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <TeamSettingsPage />
                    </ProtectedRoute>
                } />
                <Route path="/projects" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <ProjectsPage />
                    </ProtectedRoute>
                } />
                <Route path="/contributions" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <ContributionsPage />
                    </ProtectedRoute>
                } />
                <Route path="/people" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <PeoplePage />
                    </ProtectedRoute>
                } />
                <Route path="/collaboration" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <CollaborationPage />
                    </ProtectedRoute>
                } />
                <Route path="/applications" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <ApplicationsPage />
                    </ProtectedRoute>
                } />
                <Route path="/organization-invitations" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <OrganizationInvitationsPage />
                    </ProtectedRoute>
                } />
                <Route path="/organizations/:slug/workspace" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <OrganizationWorkspacePage />
                    </ProtectedRoute>
                } />
                <Route path="/teams/:teamSlug/projects/:projectSlug/settings" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <ProjectSettingsPage />
                    </ProtectedRoute>
                } />
                <Route path="/teams/:teamSlug/projects/:projectSlug/showcase" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.CLIENT, USER_ROLES.FREELANCER, USER_ROLES.ADMIN]}>
                        <ShowcaseEditorPage />
                    </ProtectedRoute>
                } />

                {/* Admin Routes */}
                <Route path="/admin/dashboard" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
                        <AdminDashboard />
                    </ProtectedRoute>
                } />
                <Route path="/admin/tasks" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
                        <AdminTasks />
                    </ProtectedRoute>
                } />
                <Route path="/admin/users" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
                        <AdminUsers />
                    </ProtectedRoute>
                } />
                <Route path="/admin/analytics" element={
                    <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
                        <AdminAnalytics />
                    </ProtectedRoute>
                } />

            </Route>

            {/* 404 Not Found */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}

/**
 * Get dashboard route based on user role
 */
function getDashboardRoute(role) {
    const routes = {
        [USER_ROLES.CLIENT]: '/client/dashboard',
        [USER_ROLES.FREELANCER]: '/freelancer/dashboard',
        [USER_ROLES.ADMIN]: '/admin/dashboard'
    };
    return routes[role] || '/';
}

export default App;
