# ShuttleCoach SEA: Formal UML 2.0 Architectural Diagrams Suite

**Standard:** UML 2.0 Specification & Classic Monochrome Notation  
**Project:** ShuttleCoach SEA (AI Badminton Tactical Coaching Progressive Web App)  
**Version:** 1.0.0-RELEASE  
**Date:** 2026-11-12  
**Status:** Approved Architectural Baseline  

---

## 1.0 Overview & Classic Monochrome UML Styling Directives

All architectural diagrams in this specification adhere strictly to **Classic Monochrome UML 2.0 notation**:
- **Palette**: Clean black-and-white vector aesthetics with solid black lines (`#000000`), white fills (`#ffffff`), and light monochrome accents (`#f4f4f4`).
- **Stereotypes**: Formal UML stereotypes (`<<subsystem>>`, `<<actor>>`, `<<interface>>`, `<<include>>`, `<<extend>>`, `<<service>>`).
- **Sanitization**: All node labels and message text are sanitized alphanumeric strings enclosed in double quotes; raw HTML tags are strictly prohibited to prevent cross-site scripting and parser compilation failures.

---

## 2.0 Use Case Diagram (SPEC-02)

### 2.1 Diagram Description & Boundary Architecture
The UML 2.0 Use Case Model formally maps the functional capabilities of ShuttleCoach SEA across two system boundaries:
1. `<<subsystem>> ShuttleCoach SEA (Offline PWA Core)`: The primary, autonomous client boundary encapsulating all offline on-court coaching, tactical inference, coordinate validation, and local storage operations.
2. `<<subsystem>> Optional Cloud Sync Tier`: The secondary, non-blocking cloud boundary providing background model version synchronization, anonymous telemetry ingestion, and future video staging contracts.

The diagram models four system actors:
- **Grassroots Youth Player** (`<<actor>>` Human): Executes tactical queries, receives visual trajectory advice, and simulates mini-rally sequences.
- **Rural Physical Education Coach** (`<<actor>>` Human): Configures regional playstyles, conducts group demonstrations, utilizes rapid drill reset, and stages video clips.
- **Client PWA Runtime** (`<<actor>>` Software Daemon): Orchestrates offline asset pre-caching, verifies SHA-256 model checksums, executes in-browser Wasm SIMD tensor inference, and monitors network state.
- **Backend Service** (`<<actor>>` Cloud Daemon): Serves model version metadata and ingests batched anonymous telemetry.

### 2.2 Formal Mermaid Source (`use-case-system`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'tertiaryColor': '#ffffff'}}}%%
flowchart TB
    %% Actors
    subgraph HumanActors ["Human Actors (Field)"]
        Player["<<actor>>\nGrassroots Youth Player"]
        Coach["<<actor>>\nRural Physical Education Coach"]
    end

    subgraph SystemActors ["Automated System Actors"]
        Runtime["<<actor>>\nClient PWA Runtime"]
        CloudBackend["<<actor>>\nBackend Service"]
    end

    %% Subsystem 1: Offline PWA Core
    subgraph CorePWA ["<<subsystem>> ShuttleCoach SEA (Offline PWA Core)"]
        direction TB
        UC01(["UC-01: Query Tactical Shot &\nOptimal Landing Zone"])
        UC02(["UC-02: Configure Regional\nPlaystyle Conditioning"])
        UC03(["UC-03: Simulate Interactive\nMini-Rally Chaining"])
        UC04(["UC-04: View Youth Tactical\nCoaching Cues & Footwork"])
        UC05(["UC-05: Pre-cache Assets &\nONNX Model Weights"])
        UC06(["UC-06: Verify Offline Cache\nIntegrity via SHA-256"])
        UC07(["UC-07: Execute In-Browser\nWasm SIMD Tensor Inference"])
        UC08(["UC-08: Validate Court Metric\nCoordinates & Clamping"])
    end

    %% Subsystem 2: Optional Cloud Sync Tier
    subgraph CloudSync ["<<subsystem>> Optional Cloud Sync Tier"]
        direction TB
        UC09(["UC-09: Check Cloud Model\nVersion Update (Non-blocking)"])
        UC10(["UC-10: Flush Ephemeral\nAnonymous Telemetry"])
        UC11(["UC-11: Stage Smartphone\nVideo Clip for Cloud (v2 Preview)"])
    end

    %% Actor to Use Case Associations
    Player --- UC01
    Player --- UC03
    Coach --- UC01
    Coach --- UC02
    Coach --- UC11
    Runtime --- UC05
    Runtime --- UC07

    %% Include Relationships
    UC01 -. "<<include>>" .-> UC08
    UC01 -. "<<include>>" .-> UC07
    UC01 -. "<<include>>" .-> UC04
    UC02 -. "<<include>>" .-> UC07
    UC05 -. "<<include>>" .-> UC06
    UC07 -. "<<include>>" .-> UC06

    %% Extend Relationships
    UC03 -. "<<extend>>" .-> UC01
    UC11 -. "<<extend>>" .-> UC01
    UC09 -. "<<extend>>" .-> UC05
    UC10 -. "<<extend>>" .-> UC01

    %% Cloud Associations
    UC09 --- CloudBackend
    UC10 --- CloudBackend
    UC11 --- CloudBackend

    %% Styling Directives (Classic Monochrome)
    classDef actorStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef ucStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef subStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,stroke-dasharray: 4 4,color:#000000;

    class Player,Coach,Runtime,CloudBackend actorStyle;
    class UC01,UC02,UC03,UC04,UC05,UC06,UC07,UC08,UC09,UC10,UC11 ucStyle;
    class CorePWA,CloudSync subStyle;
```
