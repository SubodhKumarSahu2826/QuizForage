import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  questions: unknown; // JSONB from database
  created_at: string;
}

interface Question {
  question: string;
  options: string[];
  correct: number;
}

interface Session {
  id: string;
  quiz_id: string;
  host_id: string;
  room_code: string;
  status: "waiting" | "playing" | "finished";
  current_question_index: number;
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
}

interface Participant {
  id: string;
  session_id: string;
  name: string;
  score: number;
  joined_at: string;
}

interface SessionAnswer {
  id: string;
  session_id: string;
  participant_id: string;
  question_index: number;
  answer: string;
  is_correct: boolean;
  time_taken_ms: number | null;
  answered_at: string;
}

// Generate a random 6-character room code
const generateRoomCode = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export function useQuizzes(userId: string | undefined) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchQuizzes = useCallback(async () => {
    if (!userId) {
      setQuizzes([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("quizzes")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching quizzes:", error);
      toast({
        title: "Error",
        description: "Failed to load quizzes",
        variant: "destructive",
      });
    } else {
      setQuizzes((data || []) as unknown as Quiz[]);
    }
    setLoading(false);
  }, [userId, toast]);

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  const saveQuiz = async (title: string, description: string, questions: Question[]) => {
    if (!userId) return null;

    const { data, error } = await supabase
      .from("quizzes")
      .insert({
        user_id: userId,
        title,
        description,
        questions: questions as unknown as any,
      })
      .select()
      .single();

    if (error) {
      console.error("Error saving quiz:", error);
      toast({
        title: "Error",
        description: "Failed to save quiz",
        variant: "destructive",
      });
      return null;
    }

    setQuizzes((prev) => [data as unknown as Quiz, ...prev]);
    return data as unknown as Quiz;
  };

  return { quizzes, loading, saveQuiz, refetch: fetchQuizzes };
}

interface SessionWithParticipants extends Session {
  session_participants?: Participant[];
}

export function useQuizSessions(userId: string | undefined) {
  const [sessions, setSessions] = useState<SessionWithParticipants[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (!userId) {
      setSessions([]);
      setLoading(false);
      return;
    }

    const fetchSessions = async () => {
      const { data, error } = await supabase
        .from("quiz_sessions")
        .select("*, session_participants(*)")
        .eq("host_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching sessions:", error);
        toast({
          title: "Error",
          description: "Failed to load sessions",
          variant: "destructive",
        });
      } else {
        setSessions((data || []) as unknown as SessionWithParticipants[]);
      }
      setLoading(false);
    };

    fetchSessions();
  }, [userId, toast]);

  return { sessions, loading };
}

export function useHostSession(userId: string | undefined) {
  const [session, setSession] = useState<Session | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Subscribe to participant changes
  useEffect(() => {
    if (!session?.id) return;

    const channel = supabase
      .channel(`session-${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_participants",
          filter: `session_id=eq.${session.id}`,
        },
        async () => {
          // Refetch participants on any change
          const { data } = await supabase
            .from("session_participants")
            .select("*")
            .eq("session_id", session.id)
            .order("score", { ascending: false });
          if (data) setParticipants(data as Participant[]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.id]);

  const createSession = async (quizId: string) => {
    if (!userId) return null;
    setLoading(true);

    // Fetch quiz data
    const { data: quizData, error: quizError } = await supabase
      .from("quizzes")
      .select("*")
      .eq("id", quizId)
      .single();

    if (quizError || !quizData) {
      toast({
        title: "Error",
        description: "Failed to load quiz",
        variant: "destructive",
      });
      setLoading(false);
      return null;
    }
    
    const fetchedQuiz = quizData as unknown as Quiz;

    // Generate unique room code
    let roomCode = generateRoomCode();
    let attempts = 0;
    while (attempts < 10) {
      const { data: existing } = await supabase
        .from("quiz_sessions")
        .select("id")
        .eq("room_code", roomCode)
        .maybeSingle();
      
      if (!existing) break;
      roomCode = generateRoomCode();
      attempts++;
    }

    // Create session
    const { data: sessionData, error: sessionError } = await supabase
      .from("quiz_sessions")
      .insert({
        quiz_id: quizId,
        host_id: userId,
        room_code: roomCode,
        status: "waiting",
        current_question_index: 0,
      })
      .select()
      .single();

    if (sessionError || !sessionData) {
      console.error("Error creating session:", sessionError);
      toast({
        title: "Error",
        description: "Failed to create session",
        variant: "destructive",
      });
      setLoading(false);
      return null;
    }

    setQuiz(fetchedQuiz);
    setSession(sessionData as Session);
    setLoading(false);
    return sessionData as Session;
  };

  const startQuiz = async () => {
    if (!session) return;

    const { error } = await supabase
      .from("quiz_sessions")
      .update({
        status: "playing",
        started_at: new Date().toISOString(),
      })
      .eq("id", session.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to start quiz",
        variant: "destructive",
      });
      return;
    }

    setSession({ ...session, status: "playing", started_at: new Date().toISOString() });
  };

  const nextQuestion = async () => {
    if (!session || !quiz) return;

    const nextIndex = session.current_question_index + 1;
    const isFinished = nextIndex >= (quiz.questions as Question[]).length;

    const { error } = await supabase
      .from("quiz_sessions")
      .update({
        current_question_index: nextIndex,
        status: isFinished ? "finished" : "playing",
        ended_at: isFinished ? new Date().toISOString() : null,
      })
      .eq("id", session.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to advance question",
        variant: "destructive",
      });
      return;
    }

    setSession({
      ...session,
      current_question_index: nextIndex,
      status: isFinished ? "finished" : "playing",
    });
  };

  const endSession = async () => {
    if (!session) return;

    const { error } = await supabase
      .from("quiz_sessions")
      .update({
        status: "finished",
        ended_at: new Date().toISOString(),
      })
      .eq("id", session.id);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to end session",
        variant: "destructive",
      });
      return;
    }

    setSession({ ...session, status: "finished" });
  };

  return {
    session,
    quiz,
    participants,
    loading,
    createSession,
    startQuiz,
    nextQuestion,
    endSession,
  };
}

export function useJoinSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Subscribe to session and participant changes
  useEffect(() => {
    if (!session?.id) return;

    const sessionChannel = supabase
      .channel(`join-session-${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "quiz_sessions",
          filter: `id=eq.${session.id}`,
        },
        (payload) => {
          setSession(payload.new as Session);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_participants",
          filter: `session_id=eq.${session.id}`,
        },
        async () => {
          const { data } = await supabase
            .from("session_participants")
            .select("*")
            .eq("session_id", session.id)
            .order("score", { ascending: false });
          if (data) setParticipants(data as Participant[]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sessionChannel);
    };
  }, [session?.id]);

  const joinSession = async (roomCode: string, name: string) => {
    setLoading(true);
    setError(null);

    // Find session by room code
    const { data: sessionData, error: sessionError } = await supabase
      .from("quiz_sessions")
      .select("*")
      .eq("room_code", roomCode.toUpperCase())
      .maybeSingle();

    if (sessionError || !sessionData) {
      setError("Invalid room code. Please check and try again.");
      setLoading(false);
      return false;
    }

    if (sessionData.status === "finished") {
      setError("This quiz session has already ended.");
      setLoading(false);
      return false;
    }

    // Fetch quiz data
    const { data: quizData, error: quizError } = await supabase
      .from("quizzes")
      .select("*")
      .eq("id", sessionData.quiz_id)
      .single();

    if (quizError || !quizData) {
      setError("Failed to load quiz data.");
      setLoading(false);
      return false;
    }

    // Create participant
    const { data: participantData, error: participantError } = await supabase
      .from("session_participants")
      .insert({
        session_id: sessionData.id,
        name,
        score: 0,
      })
      .select()
      .single();

    if (participantError || !participantData) {
      setError("Failed to join session.");
      setLoading(false);
      return false;
    }

    setSession(sessionData as Session);
    setQuiz(quizData as unknown as Quiz);
    setParticipant(participantData as Participant);
    setLoading(false);
    return true;
  };

  const submitAnswer = async (
    questionIndex: number,
    answerIndex: number,
    isCorrect: boolean,
    timeTakenMs: number
  ) => {
    if (!session || !participant) return;

    // Record the answer
    await supabase.from("session_answers").insert({
      session_id: session.id,
      participant_id: participant.id,
      question_index: questionIndex,
      answer: answerIndex.toString(),
      is_correct: isCorrect,
      time_taken_ms: timeTakenMs,
    });

    // Update score if correct
    if (isCorrect) {
      const pointsEarned = Math.max(100, 1000 - timeTakenMs / 10);
      const newScore = (participant.score || 0) + Math.round(pointsEarned);

      await supabase
        .from("session_participants")
        .update({ score: newScore })
        .eq("id", participant.id);

      setParticipant({ ...participant, score: newScore });
    }
  };

  return {
    session,
    quiz,
    participant,
    participants,
    loading,
    error,
    joinSession,
    submitAnswer,
  };
}
