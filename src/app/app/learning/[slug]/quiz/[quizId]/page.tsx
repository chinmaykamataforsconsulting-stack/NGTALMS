"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { ArrowLeft, Award, Clock, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

interface QuizOption {
  id: string;
  optionText: string;
  sortOrder: number;
}

interface QuizQuestion {
  id: string;
  promptText: string;
  questionType: string;
  points: number;
  sortOrder: number;
  options: QuizOption[];
}

interface QuizData {
  id: string;
  title: string;
  description: string;
  timeLimitMinutes: number;
  passingPercentage: number;
  questions: QuizQuestion[];
}

interface QuizPageProps {
  params: {
    slug: string;
    quizId: string;
  };
}

export default function QuizAssessmentPage({ params }: QuizPageProps) {
  const { toast } = useToast();

  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(true);
  const [answers, setAnswers] = useState<{ [key: string]: string }>({});
  const [timeLeft, setTimeLeft] = useState(600);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<{
    scorePercentage: number;
    isPassed: boolean;
    correctCount: number;
    totalQuestions: number;
    certificate: { certificateNumber: string; qrVerificationUrl: string } | null;
  } | null>(null);

  // Fetch quiz metadata and questions (options strictly omit isCorrect)
  useEffect(() => {
    let isMounted = true;
    async function loadQuiz() {
      try {
        const res = await fetch(`/api/v1/quizzes/${params.quizId}`);
        const data = await res.json();
        if (data.success && data.data && isMounted) {
          setQuizData(data.data);
          if (data.data.timeLimitMinutes) {
            setTimeLeft(data.data.timeLimitMinutes * 60);
          }
        }
      } catch (err) {
        console.error("Failed to load quiz metadata", err);
      } finally {
        if (isMounted) setIsLoadingQuiz(false);
      }
    }
    loadQuiz();
    return () => {
      isMounted = false;
    };
  }, [params.quizId]);

  useEffect(() => {
    if (timeLeft <= 0 || quizResult) return;
    const timer = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, quizResult]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/v1/quizzes/${params.quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      const data = await res.json();

      if (data.success) {
        setQuizResult(data.data);
        if (data.data.isPassed) {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.5 } });
          toast({
            type: "success",
            title: `Quiz Passed with ${data.data.scorePercentage}%! 🏆`,
            message: data.data.certificate
              ? "Official Certificate of SDET Mastery Issued!"
              : "Lesson completed and XP awarded!",
          });
        } else {
          toast({
            type: "error",
            title: "Assessment Not Passed",
            message: `Scored ${data.data.scorePercentage}%. Passing score is 70%. You can review and reattempt.`,
          });
        }
      } else {
        toast({ type: "error", title: "Submission Failed", message: data.error?.message || "Error submitting quiz" });
      }
    } catch {
      toast({ type: "error", title: "Submission Failed", message: "Error submitting quiz" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReattempt = () => {
    setQuizResult(null);
    setAnswers({});
    setTimeLeft(quizData?.timeLimitMinutes ? quizData.timeLimitMinutes * 60 : 600);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  // Fallback questions if database / API returned no questions
  const questions: QuizQuestion[] =
    quizData?.questions && quizData.questions.length > 0
      ? quizData.questions
      : [
          {
            id: "q1",
            promptText:
              "Which protocol is natively used in Selenium 4 for direct browser communication without JSON Wire Protocol encoding?",
            questionType: "SINGLE_CHOICE",
            points: 10,
            sortOrder: 1,
            options: [
              { id: "opt1_1", optionText: "W3C WebDriver Protocol", sortOrder: 1 },
              { id: "opt1_2", optionText: "Legacy JSON Wire Protocol", sortOrder: 2 },
              { id: "opt1_3", optionText: "SOAP XML Web Service", sortOrder: 3 },
              { id: "opt1_4", optionText: "gRPC Protobuf Stream", sortOrder: 4 },
            ],
          },
          {
            id: "q2",
            promptText:
              "What is the recommended Java construct to ensure thread-safe WebDriver instances during parallel test execution?",
            questionType: "SINGLE_CHOICE",
            points: 10,
            sortOrder: 2,
            options: [
              { id: "opt2_1", optionText: "ThreadLocal<WebDriver>", sortOrder: 1 },
              { id: "opt2_2", optionText: "Static Global Singleton WebDriver", sortOrder: 2 },
              { id: "opt2_3", optionText: "Volatile Variable", sortOrder: 3 },
              { id: "opt2_4", optionText: "Synchronized Block in every Test", sortOrder: 4 },
            ],
          },
        ];

  return (
    <div className="min-h-screen bg-surface-bg flex flex-col">
      {/* Top Header */}
      <header className="h-16 bg-white border-b border-surface-border px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
        <Link href={`/app/learning/${params.slug}`}>
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Classroom
          </Button>
        </Link>

        <div className="flex items-center gap-3">
          <Badge variant="brand" size="md" dot>
            Technical Examination
          </Badge>
          {!quizResult && (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 rounded-full border border-amber-200 text-amber-800 text-xs font-mono font-bold">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {minutes.toString().padStart(2, "0")}:{seconds.toString().padStart(2, "0")}
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-10 w-full text-left">
        {quizResult ? (
          /* Result Summary Card */
          <Card className="p-8 border-slate-200 bg-white text-center space-y-6 shadow-card animate-in zoom-in-95 duration-300">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
                quizResult.isPassed ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
              }`}
            >
              {quizResult.isPassed ? <Award className="w-10 h-10" /> : <AlertCircle className="w-10 h-10" />}
            </div>

            <div className="space-y-1">
              <h2 className="font-heading text-2xl font-extrabold text-slate-900">
                {quizResult.isPassed ? "Congratulations! You Passed!" : "Assessment Not Passed"}
              </h2>
              <p className="text-sm text-slate-500">
                You scored {quizResult.scorePercentage}% ({quizResult.correctCount} of {quizResult.totalQuestions}{" "}
                correct). Passing mark is 70%.
              </p>
            </div>

            {quizResult.certificate && (
              <div className="p-6 bg-gradient-to-r from-brand-50 to-cyanAccent-50 rounded-2xl border-2 border-brand-200 text-left space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Official Certificate Issued!
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Certificate Serial ID:{" "}
                  <span className="font-mono font-bold text-brand-700">
                    {quizResult.certificate.certificateNumber}
                  </span>
                </p>
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <Link href="/app/certificates" className="flex-1">
                    <Button variant="glow" size="md" className="w-full">
                      View My Certificates
                    </Button>
                  </Link>
                  <Link href={`/app/learning/${params.slug}`} className="flex-1">
                    <Button variant="outline" size="md" className="w-full">
                      Return to Classroom
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            {!quizResult.isPassed && (
              <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={handleReattempt}
                  variant="glow"
                  size="md"
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                >
                  Reattempt Quiz
                </Button>
                <Link href={`/app/learning/${params.slug}`}>
                  <Button variant="outline" size="md">
                    Back to Classroom
                  </Button>
                </Link>
              </div>
            )}

            {quizResult.isPassed && !quizResult.certificate && (
              <div className="pt-4 flex justify-center">
                <Link href={`/app/learning/${params.slug}`}>
                  <Button variant="glow" size="md">
                    Return to Classroom
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        ) : isLoadingQuiz ? (
          <div className="py-20 text-center text-slate-400">Loading quiz questions...</div>
        ) : (
          /* Quiz Questions Form */
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-1">
              <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                Module Examination
              </span>
              <h1 className="font-heading text-2xl font-extrabold text-slate-900">
                {quizData?.title || "Selenium 4 Architecture & Thread Safety Quiz"}
              </h1>
              <p className="text-xs text-slate-500">
                {quizData?.description || "Answer all questions carefully to demonstrate concept mastery and qualify for certification."}
              </p>
            </div>

            {questions.map((question, qIdx) => (
              <Card key={question.id || qIdx} className="p-6 border-slate-200 bg-white space-y-4">
                <div className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold shrink-0">
                    {qIdx + 1}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900">
                    {question.promptText}
                  </h3>
                </div>

                <div className="space-y-2.5 pl-9">
                  {question.options.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        answers[question.id] === opt.optionText
                          ? "border-brand-600 bg-brand-50/50 text-brand-900"
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name={question.id}
                        checked={answers[question.id] === opt.optionText}
                        onChange={() => setAnswers({ ...answers, [question.id]: opt.optionText })}
                        className="w-4 h-4 text-brand-600"
                      />
                      <span>{opt.optionText}</span>
                    </label>
                  ))}
                </div>
              </Card>
            ))}

            <Button
              type="submit"
              variant="glow"
              size="lg"
              isLoading={isSubmitting}
              className="w-full font-bold"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Submit Examination & Evaluate Score
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
