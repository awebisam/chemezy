//! The web server: it turns HTTP requests into calls to `chemistry`.

mod chemistry;

use axum::{
    Json, Router,
    routing::{get, post},
};
use serde::Deserialize;
use tower_http::services::ServeDir;

use chemistry::{Chemical, ChemicalId, Reaction, SHELF};

/// The body of `POST /api/react`, for example
/// `{"first": "hydrochloric_acid", "second": "sodium_hydroxide"}`.
#[derive(Deserialize)]
struct Mix {
    first: ChemicalId,
    second: ChemicalId,
}

async fn chemicals() -> Json<&'static [Chemical]> {
    Json(&SHELF)
}

// axum reads the JSON and builds the `Mix` before this runs. A chemical that is
// not in the enum is turned away with an error, so no check is needed here.
async fn react(Json(mix): Json<Mix>) -> Json<Reaction> {
    Json(chemistry::react(mix.first, mix.second))
}

#[tokio::main]
async fn main() -> std::io::Result<()> {
    let app = Router::new()
        .route("/api/chemicals", get(chemicals))
        .route("/api/react", post(react))
        // Every other address is a file from the built game.
        .fallback_service(ServeDir::new("web/dist"));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    println!("Chemezy is running at http://localhost:3000");
    axum::serve(listener, app).await
}
