package main

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"

	"github.com/tjhughesdev/gripsync/internal/admin"
	"github.com/tjhughesdev/gripsync/internal/auth"
	"github.com/tjhughesdev/gripsync/internal/bookings"
	"github.com/tjhughesdev/gripsync/internal/classes"
	"github.com/tjhughesdev/gripsync/internal/database"
	"github.com/tjhughesdev/gripsync/internal/gym"
	"github.com/tjhughesdev/gripsync/internal/schedule"
)

func main() {
	const port = "8080"

	// ------------------------
	// 1. Load environment
	// ------------------------
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Error loading .env file")
	}

	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		log.Fatal("couldn't get jwt secret from .env")
	}

	// ------------------------
	// 2. Connect to DB
	// ------------------------
	connStr := os.Getenv("DATABASE_URL")
	fmt.Println("Connection String:", connStr)

	dbConn, err := sql.Open("pgx", connStr)
	if err != nil {
		log.Fatal("Could not open db:", err)
	}

	if err := dbConn.Ping(); err != nil {
		log.Fatal("Could not connect to db:", err)
	}

	queries := database.New(dbConn)

	// ------------------------
	// 3. Router
	// ------------------------
	mux := http.NewServeMux()

	// ========================
	// AUTH
	// ========================
	authHandler := auth.NewHandler(queries, secret)

	mux.HandleFunc("POST /auth/register", authHandler.Register)
	mux.HandleFunc("POST /auth/login", authHandler.Login)

	// ========================
	// GYMS
	// ========================
	gymHandler := gym.NewHandler(queries)

	// Create gym (user becomes owner)
	mux.Handle(
		"POST /gyms",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(gymHandler.CreateGym),
		),
	)

	// Delete gym (owner only)
	mux.Handle(
		"DELETE /gyms/{gym_id}",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(gymHandler.DeleteGym),
		),
	)

	// Join gym as member
	mux.Handle("POST /gyms/{gym_id}/join",
	auth.AuthMiddleware(secret)(
		http.HandlerFunc(gymHandler.JoinGym),
		),
	)

	// ========================
	// CLASS TEMPLATES
	// ========================
	classesHandler := classes.NewHandler(queries)

	// Create recurring class template
	mux.Handle(
		"POST /gyms/{gym_id}/class-templates",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(classesHandler.CreateClassTemplate),
		),
	)

	// Delete template (owner only)
	mux.Handle(
		"DELETE /gyms/{gym_id}/class-templates/{template_id}",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(classesHandler.DeleteClassTemplate),
		),
	)

	// ========================
	// SCHEDULE (READ ONLY)
	// ========================
	scheduleHandler := schedule.NewHandler(queries)

	// for development isnt behind auth
	mux.Handle(
		"GET /gyms/{gym_id}/schedule",
		// auth.AuthMiddleware(secret)( // enable later
		http.HandlerFunc(scheduleHandler.GetSchedule),
		// ),
	)

	// ========================
	// BOOKINGS
	// ========================

	// Book a class session
	bookingsHandler := bookings.NewHandler(queries)
	mux.Handle(
		"POST /sessions/{session_id}/book",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(bookingsHandler.BookSession),
		),
	)
	

	// Cancel booking
	mux.Handle(
		"DELETE /sessions/{session_id}/book",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(bookingsHandler.CancelBooking),
		),
	)

	// Get current user's bookings
	mux.Handle(
		"GET /me/bookings",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(bookingsHandler.GetUserBookings),
		),
	)

	// ========================
	// ADMIN (DEV ONLY)
	// ========================
	adminHandler := admin.NewHandler(queries)

	// ⚠️ NEVER expose this in production
	mux.HandleFunc("POST /admin/reset", adminHandler.Reset)

	// ------------------------
	// 4. Server
	// ------------------------
	srv := &http.Server{
		Addr:    ":" + port,
		Handler: mux,
	}

	log.Println("server starting on port", port)
	log.Fatal(srv.ListenAndServe())
}