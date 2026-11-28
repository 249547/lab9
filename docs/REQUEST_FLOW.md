# NestJS request flow in Nook

Every request to the store passes through the same stages, in this order:

```
 Incoming request
        |
        v
 1. MIDDLEWARE            RequestContextMiddleware, LocalsMiddleware
        |
        v
 2. GUARDS                CsrfGuard (global) -> RolesGuard (global) -> AuthGuard (controller)
        |                   deny  ----------------------------------+
        v                                                           |
 3. INTERCEPTORS (before) LoggingInterceptor (global) -> TransformInterceptor (controller)
        |                                                           |
        v                                                           |
 4. PIPES                 TrimStringsPipe -> ValidationPipe (global) -> SortKeyPipe / ParseIntPipe (parameter)
        |                   invalid ---------------------------------+
        v                                                           |
 5. CONTROLLER            the route handler                         |
        |                                                           |
        v                                                           |
 6. SERVICE               business logic and database               |
        |                   throws ---------------------------------+
        v                                                           |
 7. INTERCEPTORS (after)  run in reverse order                      |
        |                                                           v
        v                                                  8. EXCEPTION FILTERS
 Response sent                                              ApiExceptionFilter (controller)
                                                            ViewExceptionFilter (global)
                                                                    |
                                                                    v
                                                             Response sent
```

Anything thrown in stages 2 to 6 (a guard saying no, a pipe rejecting input, a service error) jumps straight to the exception filters. The code after a failed stage does not run.

Within one stage, Nest runs the **global** parts first, then **controller** level, then **route** level (then **parameter** level for pipes). Exception filters go the other way: route, controller, then global.

## Where each stage lives

| # | Stage | Files | What it does here |
| --- | --- | --- | --- |
| 1 | Middleware | `src/common/request-context.middleware.ts` | Gives the request an id (`X-Request-Id` header) and starts the trace |
| 1 | Middleware | `src/common/locals.middleware.ts` | Loads the logged-in user, cart count, flash messages and CSRF token for the templates |
| 2 | Guard | `src/common/csrf.guard.ts` (global) | Blocks form posts without the session's CSRF token |
| 2 | Guard | `src/common/roles.guard.ts` (global) | Authorization by role. Reads `@Roles()` from `src/common/roles.decorator.ts` |
| 2 | Guard | `src/common/auth.guard.ts` (controller) | Authentication: only logged-in users reach cart, checkout, reviews, orders and admin |
| 3, 7 | Interceptor | `src/common/logging.interceptor.ts` (global) | Logs before the handler and the time taken after it |
| 3, 7 | Interceptor | `src/common/transform.interceptor.ts` (API controller) | Wraps JSON results in `{ success, data, meta }` |
| 4 | Pipe | `src/common/trim-strings.pipe.ts` (global, custom) | Trims spaces from text fields (not passwords) |
| 4 | Pipe | `src/common/traced-validation.pipe.ts` (global) | Nest's `ValidationPipe`: checks bodies against the DTO classes and drops unknown fields |
| 4 | Pipe | `src/common/sort-key.pipe.ts` (parameter, custom) | Turns `?sort=` into a known value, with a safe fallback |
| 4 | Pipe | `ParseIntPipe` (parameter, built in) | Turns `:id` into a number, or answers 400 |
| 4 | DTOs | `src/cart/dto`, `src/reviews/dto`, `src/products/dto` | The rules `ValidationPipe` checks (`class-validator` decorators) |
| 5 | Controller | `src/*/*.controller.ts` | Receive the request, call services, render or redirect |
| 5 | Decorator | `src/common/roles.decorator.ts` | `@Roles('admin')` and `@CurrentUserId()` |
| 6 | Service | `src/*/*.service.ts` | Business rules and database access |
| 8 | Filter | `src/common/api-exception.filter.ts` (API controller) | Errors from `/api/*` as JSON |
| 8 | Filter | `src/common/view-exception.filter.ts` (global) | Login redirect, "back to the form" for bad input, error pages |

Stages are wired together in `src/app.module.ts` (`configure()` for middleware, `APP_GUARD`, `APP_INTERCEPTOR`, `APP_PIPE`, `APP_FILTER` for the global ones). Controller-level parts use `@UseGuards`, `@UseInterceptors`, `@UseFilters` on the controller class.

## Watch it happen

Each stage writes one line to the console, tagged with the request id, so you can follow a single request through the whole flow. This is on by default; set `FLOW_TRACE=false` to turn it off (it is off by default when `NODE_ENV=production`).

Try these in a browser while the server runs and read the console, or use the JSON routes with curl.

### A. A valid form post (add to cart)

```
01 MIDDLEWARE           RequestContextMiddleware: POST /cart/add
02 MIDDLEWARE           LocalsMiddleware: user #8, CSRF token ready
03 GUARD                CsrfGuard (global): CSRF token valid, allowed
04 GUARD                RolesGuard (global): no role required, allowed
05 GUARD                AuthGuard (controller): user #8 is logged in, allowed
06 INTERCEPTOR (before) LoggingInterceptor (global): about to run CartController.add()
07 PIPE                 TrimStringsPipe (global): trimming text fields in the request body
08 PIPE                 ValidationPipe (global): checking body against AddToCartDto
09 CONTROLLER           CartController.add(): product 3 x 2
10 SERVICE              CartService.add(): user #8, product 3, quantity 2
11 INTERCEPTOR (after)  LoggingInterceptor (global): handler finished in 3ms
12 RESPONSE             302 sent after 5ms
```

### B. A pipe rejects the input (quantity 0)

The controller and service never run. The filter sends the visitor back to the form with the message "Quantity must be at least 1."

```
05 GUARD                AuthGuard (controller): user #8 is logged in, allowed
06 INTERCEPTOR (before) LoggingInterceptor (global): about to run CartController.add()
07 PIPE                 TrimStringsPipe (global): trimming text fields in the request body
08 PIPE                 ValidationPipe (global): checking body against AddToCartDto
09 INTERCEPTOR (after)  LoggingInterceptor (global): handler threw BadRequestException after 0ms
10 FILTER               ViewExceptionFilter (global): caught BadRequestException (400)
11 RESPONSE             302 sent after 2ms
```

### C. A guard says no (a customer opens `/admin/products`)

Stopped at the guard stage: no interceptor, pipe or controller runs.

```
03 GUARD                CsrfGuard (global): GET is read-only, allowed
04 GUARD                RolesGuard (global): needs [admin], user has "customer", denied
05 FILTER               ViewExceptionFilter (global): caught ForbiddenException (403)
06 RESPONSE             403 sent after 3ms
```

### D. A guest opens a protected page (`/cart`)

```
04 GUARD                RolesGuard (global): no role required, allowed
05 GUARD                AuthGuard (controller): not logged in, denied
06 FILTER               ViewExceptionFilter (global): caught UnauthorizedException (401)
07 RESPONSE             302 sent after 1ms          (redirect to /login)
```

### E. The JSON API (`GET /api/products/3`)

Two interceptors wrap the handler: the "after" parts run in reverse order, so the controller-level one finishes first.

```
05 INTERCEPTOR (before) LoggingInterceptor (global): about to run ApiController.getProduct()
06 INTERCEPTOR (before) TransformInterceptor (controller): will wrap the result in { success, data, meta }
07 CONTROLLER           ApiController.getProduct(): product 3
08 INTERCEPTOR (after)  TransformInterceptor (controller): wrapped result
09 INTERCEPTOR (after)  LoggingInterceptor (global): handler finished in 1ms
10 RESPONSE             200 sent after 1ms
```

### F. An API error (`GET /api/products/999`)

The controller-level `ApiExceptionFilter` catches it before the global filter would, so the answer is JSON.

```
07 CONTROLLER           ApiController.getProduct(): product 999
08 INTERCEPTOR (after)  LoggingInterceptor (global): handler threw NotFoundException after 1ms
09 FILTER               ApiExceptionFilter (controller): 404, answering with JSON
10 RESPONSE             404 sent after 2ms
```

## Things to try

| Request | What it shows |
| --- | --- |
| `GET /?sort=bogus` | `SortKeyPipe` falls back to "featured" instead of failing |
| `GET /products/abc` | `ParseIntPipe` rejects the id: pipe stage, then filter (400 page) |
| `POST /cart/add` with `quantity=30` | `ValidationPipe` rejects it using the rule in `AddToCartDto` |
| Sign up with a name of `"   Sam   "` | `TrimStringsPipe` stores `Sam` |
| `GET /api/cart` while logged out | `AuthGuard` denies; `ApiExceptionFilter` answers 401 JSON instead of redirecting |
| `GET /api/cart` while logged in | `@CurrentUserId()` reads the user id from the session |
| Log in as the admin and open `/admin/products` | `@Roles('admin')` passes `RolesGuard` |
| Same page as a normal customer | `RolesGuard` answers 403 |

## Notes

- **Page controllers vs. the API.** Page controllers use `@Res()` and call `res.render()` or `res.redirect()` themselves, so the response is already sent inside the handler and interceptors cannot rewrite it. The API handlers just `return` a value, so `TransformInterceptor` can wrap it.
- **Where validation happens.** Cart, review and admin forms use DTOs, so a bad value stops at the pipe stage. Signup, login and checkout keep their checks in the service so they can show a message next to each field on the same page.
- **Back to the form.** When `ValidationPipe` rejects a form post, the global filter returns the visitor to the page they came from (using the `Referer` header) with the first error message. With no `Referer`, they see the 400 error page instead.
- **Admin account.** On first start a development admin is created: `admin@nook.local` / `admin12345`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to choose your own. In production nothing is created unless both are set.
