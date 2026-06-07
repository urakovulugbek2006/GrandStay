using System.Text;
using HotelOS.Identity.Core.Entities;
using HotelOS.Identity.Core.Enums;
using HotelOS.Identity.Core.Interfaces;
using HotelOS.Identity.Core.Services;
using HotelOS.Identity.Infrastructure.Data;
using HotelOS.Identity.Infrastructure.Repositories;
using HotelOS.Identity.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// ── Serilog ───────────────────────────────────────────────────
builder.Host.UseSerilog((ctx, cfg) =>
{
    cfg.ReadFrom.Configuration(ctx.Configuration).WriteTo.Console();
    if (!ctx.HostingEnvironment.IsProduction())
        cfg.WriteTo.File("logs/identity-.log", rollingInterval: RollingInterval.Day);
});

// ── Database ──────────────────────────────────────────────────
builder.Services.AddDbContext<IdentityDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")));

// ── Repositories & Services ───────────────────────────────────
builder.Services.AddScoped<IAccountRepository, AccountRepository>();
builder.Services.AddScoped<IStaffProfileRepository, StaffProfileRepository>();
builder.Services.AddScoped<IIdentityService, IdentityService>();
builder.Services.AddSingleton<JwtTokenService>();

// ── JWT Authentication ────────────────────────────────────────
var jwtKey = builder.Configuration["Jwt:Key"]
             ?? throw new InvalidOperationException("Jwt:Key is not configured.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(
            new System.Text.Json.Serialization.JsonStringEnumConverter());
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Name         = "Authorization",
        Type         = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
        Scheme       = "Bearer",
        BearerFormat = "JWT",
        In           = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Description  = "Enter your JWT token here"
    });
    c.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
    {
        {
            new Microsoft.OpenApi.Models.OpenApiSecurityScheme
            {
                Reference = new Microsoft.OpenApi.Models.OpenApiReference
                {
                    Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
                    Id   = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// ── CORS (allow Next.js frontend) ─────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
        policy.WithOrigins(
                "http://localhost:3000",
                "https://your-vercel-app.vercel.app")
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

// ── Migrate after HTTP is already serving (non-blocking) ──────
app.Lifetime.ApplicationStarted.Register(() =>
    _ = Task.Run(async () =>
    {
        using var scope = app.Services.CreateScope();
        try
        {
            var db = scope.ServiceProvider.GetRequiredService<IdentityDbContext>();
            await db.Database.MigrateAsync();

            // Dev-only bootstrap: ensure a Manager exists so the system is usable
            // on a fresh local database. Staff/manager creation via the API needs a
            // Manager token, so the very first manager has to be seeded here.
            if (app.Environment.IsDevelopment())
            {
                var identity = scope.ServiceProvider.GetRequiredService<IIdentityService>();
                var accounts = await identity.GetAllAccountsAsync();
                if (!accounts.Any(a => a.Role == AccType.Manager))
                {
                    await identity.CreateStaffAsync(
                        "manager@grandstay.com",
                        "Manager@2026",
                        AccType.Manager,
                        new StaffProfile
                        {
                            FirstName             = "Grace",
                            LastName              = "Holloway",
                            Phone                 = "+1-555-0100",
                            Department            = "Management",
                            JobTitle              = "General Manager",
                            HireDate              = DateTime.UtcNow.AddYears(-3),
                            EmergencyContactName  = "Front Desk",
                            EmergencyContactPhone = "+1-555-0000",
                        });

                    scope.ServiceProvider
                        .GetRequiredService<ILogger<Program>>()
                        .LogInformation(
                            "Seeded default Manager — manager@grandstay.com / Manager@2026");
                }
            }
        }
        catch (Exception ex)
        {
            var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
            logger.LogError(ex, "Database migration failed");
        }
    }));

app.UseSwagger();
app.UseSwaggerUI();

app.UseSerilogRequestLogging();
app.UseCors("FrontendPolicy");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/health", () => Results.Ok(new { status = "healthy" }));

app.Run();