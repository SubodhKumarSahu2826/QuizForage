import { Link, Navigate } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Users, PlayCircle, Edit, Trash2, MoreVertical, Plus, Sparkles, Clock, BarChart3, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useQuizzes, useQuizSessions } from "@/hooks/useQuizSession";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export default function Dashboard() {
  const { user, profile, isLoading } = useAuth();
  const { quizzes, loading: quizzesLoading, refetch: refetchQuizzes } = useQuizzes(user?.id);
  const { sessions, loading: sessionsLoading } = useQuizSessions(user?.id);
  const [deleteQuizId, setDeleteQuizId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Calculate stats
  const totalQuizzes = quizzes.length;
  const totalSessions = sessions.length;
  const totalParticipants = sessions.reduce((acc, session) => {
    return acc + (session.session_participants?.length || 0);
  }, 0);

  const stats = [
    { 
      label: "Total Quizzes", 
      value: totalQuizzes.toString(), 
      icon: FileText, 
      trend: totalQuizzes === 0 ? "Create your first quiz!" : `${totalQuizzes} quizzes created` 
    },
    { 
      label: "Total Sessions", 
      value: totalSessions.toString(), 
      icon: PlayCircle, 
      trend: totalSessions === 0 ? "Host a session" : `${totalSessions} sessions hosted` 
    },
    { 
      label: "Total Participants", 
      value: totalParticipants.toString(), 
      icon: Users, 
      trend: totalParticipants === 0 ? "Invite learners" : `${totalParticipants} learners` 
    },
  ];

  const handleDeleteQuiz = async () => {
    if (!deleteQuizId) return;

    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("quizzes")
        .delete()
        .eq("id", deleteQuizId);

      if (error) throw error;

      toast({
        title: "Quiz deleted",
        description: "The quiz has been permanently deleted.",
      });
      refetchQuizzes();
    } catch (error) {
      console.error("Error deleting quiz:", error);
      toast({
        title: "Error",
        description: "Failed to delete quiz. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteQuizId(null);
    }
  };

  const getSessionStatus = (quizId: string) => {
    const quizSessions = sessions.filter(s => s.quiz_id === quizId);
    if (quizSessions.length === 0) return "draft";
    const activeSessions = quizSessions.filter(s => s.status === "waiting" || s.status === "playing");
    if (activeSessions.length > 0) return "live";
    return "completed";
  };

  const getSessionCount = (quizId: string) => {
    return sessions.filter(s => s.quiz_id === quizId).length;
  };

  const statusColors = {
    draft: "bg-muted text-muted-foreground",
    live: "bg-success/10 text-success",
    completed: "bg-primary/10 text-primary",
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar isLoggedIn={!!user} userRole={profile?.role as "educator" | "learner"} />

      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}!
            </h1>
            <p className="text-muted-foreground">Manage your quizzes and track performance</p>
          </div>
          <Link to="/generator">
            <Button variant="hero" size="lg" className="w-full sm:w-auto">
              <Plus className="h-5 w-5" />
              Create Quiz
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          {stats.map((stat, index) => (
            <Card
              key={stat.label}
              variant="stat"
              className="animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="pt-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                    <p className="text-xs text-primary mt-1">{stat.trend}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <stat.icon className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quizzes Table */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Your Quizzes</CardTitle>
            <CardDescription>View and manage all your created quizzes</CardDescription>
          </CardHeader>
          <CardContent>
            {quizzesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : quizzes.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">No quizzes yet</h3>
                <p className="text-muted-foreground mb-4">Create your first quiz using AI</p>
                <Link to="/generator">
                  <Button variant="hero">
                    <Sparkles className="h-4 w-4" />
                    Generate Quiz with AI
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Name</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Created</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Questions</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Sessions</th>
                        <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quizzes.map((quiz) => {
                        const status = getSessionStatus(quiz.id);
                        const sessionCount = getSessionCount(quiz.id);
                        return (
                          <tr key={quiz.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                            <td className="py-4 px-4">
                              <div>
                                <span className="font-medium text-foreground">{quiz.title}</span>
                                {quiz.description && (
                                  <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">
                                    {quiz.description}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-sm text-muted-foreground">
                              {new Date(quiz.created_at).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-4">
                              <Badge className={statusColors[status as keyof typeof statusColors]}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </Badge>
                            </td>
                            <td className="py-4 px-4 text-sm text-muted-foreground">
                              {(quiz.questions as any[]).length}
                            </td>
                            <td className="py-4 px-4 text-sm text-muted-foreground">
                              {sessionCount}
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex justify-end gap-1">
                                <Link to={`/host?quiz=${quiz.id}`}>
                                  <Button variant="ghost" size="sm">
                                    <PlayCircle className="h-4 w-4" />
                                    Host
                                  </Button>
                                </Link>
                                <Link to={`/analytics?quiz=${quiz.id}`}>
                                  <Button variant="ghost" size="sm">
                                    <BarChart3 className="h-4 w-4" />
                                  </Button>
                                </Link>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon-sm">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem>
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      className="text-destructive"
                                      onClick={() => setDeleteQuizId(quiz.id)}
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-3">
                  {quizzes.map((quiz) => {
                    const status = getSessionStatus(quiz.id);
                    const sessionCount = getSessionCount(quiz.id);
                    return (
                      <div
                        key={quiz.id}
                        className="p-4 rounded-lg border border-border bg-card"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-medium text-foreground">{quiz.title}</h3>
                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {new Date(quiz.created_at).toLocaleDateString()}
                            </div>
                          </div>
                          <Badge className={statusColors[status as keyof typeof statusColors]}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="gap-1">
                              <Sparkles className="h-3 w-3" />
                              AI
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {(quiz.questions as any[]).length} questions
                            </span>
                          </div>
                          <div className="flex gap-1">
                            <Link to={`/host?quiz=${quiz.id}`}>
                              <Button variant="default" size="sm">
                                <PlayCircle className="h-4 w-4" />
                                Host
                              </Button>
                            </Link>
                            <Button 
                              variant="ghost" 
                              size="icon-sm"
                              onClick={() => setDeleteQuizId(quiz.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Recent Sessions */}
        {sessions.length > 0 && (
          <Card variant="elevated" className="mt-6">
            <CardHeader>
              <CardTitle>Recent Sessions</CardTitle>
              <CardDescription>Your recently hosted quiz sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sessions.slice(0, 5).map((session) => {
                  const quiz = quizzes.find(q => q.id === session.quiz_id);
                  const participantCount = session.session_participants?.length || 0;
                  return (
                    <div 
                      key={session.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-border bg-secondary/20"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-2 h-2 rounded-full ${
                          session.status === "playing" ? "bg-success animate-pulse" :
                          session.status === "waiting" ? "bg-yellow-500" :
                          "bg-muted-foreground"
                        }`} />
                        <div>
                          <p className="font-medium text-foreground">{quiz?.title || "Unknown Quiz"}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>Room: {session.room_code}</span>
                            <span>•</span>
                            <span>{participantCount} participants</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant={
                        session.status === "playing" ? "default" :
                        session.status === "waiting" ? "secondary" :
                        "outline"
                      }>
                        {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteQuizId} onOpenChange={() => setDeleteQuizId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Quiz</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this quiz? This action cannot be undone and will also delete all associated sessions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteQuiz}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
