# API Architecture Diagram

```mermaid
graph TB
    %% Nodes and Main Entry
    ClientApp([Client App])
    Gateway([API Gateway / Express])
    
    ClientApp --> Gateway

    %% System Health Section
    subgraph System [System Router]
        Health[/api/health GET/]
    end

    %% Authentication Section
    subgraph Auth [Auth Router]
        Register[/api/auth/register POST/]
        Login[/api/auth/login POST/]
        Me[/api/auth/me GET - Bearer JWT/]
    end

    %% Public Flights Section
    subgraph Flights [Flights Router - Public]
        Search[/api/flights/search GET/]
        List[/api/flights GET/]
        Detail[/api/flights/id GET/]
    end

    %% Protected Bookings Section
    subgraph Bookings [Bookings Router - Bearer JWT]
        Create[/api/bookings POST/]
        OwnList[/api/bookings GET/]
        AllList[/api/bookings/all GET - Admin/]
        BookingDetail[/api/bookings/id GET/]
        Cancel[/api/bookings/id DELETE/]
    end

    %% Payments Section
    subgraph Payments [Payments Router - Bearer JWT]
        PayCreate[/api/payments POST/]
        PayDetail[/api/payments/id GET/]
    end

    %% Gateway Routing
    Gateway --> System
    Gateway --> Auth
    Gateway --> Flights
    Gateway --> Bookings
    Gateway --> Payments

    %% Inter-process Logic
    Create --> PayCreate
    BookingDetail --> PayDetail

    %% Styling and Highlights
    classDef authHighlight fill:#fdebd0,stroke:#f39c12,stroke-width:2px;
    class Me,Create,OwnList,AllList,BookingDetail,Cancel,PayCreate,PayDetail authHighlight;
    ```