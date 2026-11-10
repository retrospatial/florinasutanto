<script lang="ts">
	import { onMount } from 'svelte';

	onMount(() => {
		(window as any).hcb_user = {
			/* L10N */
			comments_header: 'Comments',
			name_label: 'Name',
			content_label: 'Leave a comment',
			submit: 'Comment',
			logout_link:
				'<img title="log out" src="https://www.htmlcommentbox.com/static/images/door_out.svg" alt="[logout]" class="hcb-icon hcb-door-out"/>',
			admin_link:
				'<img src="https://www.htmlcommentbox.com/static/images/door_in.svg" alt="[login]" class="hcb-icon hcb-door-in"/>',
			no_comments_msg: 'No one has commented yet. Be the first!',
			add: 'Add your comment',
			again: 'Post another comment',
			rss: '<img src="https://www.htmlcommentbox.com/static/images/feed.svg" class="hcb-icon" alt="rss"/> ',
			said: 'said:',
			prev_page:
				'<img src="https://www.htmlcommentbox.com/static/images/arrow_left.png" class="hcb-icon" title="previous page" alt="[prev]"/>',
			next_page:
				'<img src="https://www.htmlcommentbox.com/static/images/arrow_right.png" class="hcb-icon" title="next page" alt="[next]"/>',
			showing: 'Showing',
			to: 'to',
			website_label: 'Website (optional)',
			email_label: 'Email (for replies)',
			anonymous: 'Anonymous',
			mod_label: '',
			subscribe: 'Email Me Replies',
			add_image: 'Add Image',
			are_you_sure: 'Do you want to flag this comment as inappropriate?',

			reply: 'Reply',
			flag: 'Flag',
			like: 'Like',

			/* dates */
			days_ago: 'days ago',
			hours_ago: 'hours ago',
			minutes_ago: 'minutes ago',
			within_the_last_minute: 'within the last minute',

			msg_thankyou: 'Thanks for commenting!',
			msg_approval: 'NOTE: This comment is not published until approved',
			msg_approval_required:
				'Thanks for commenting! Your comment will appear once approved by a moderator.',

			err_bad_html: 'Your comment contained bad html.',
			err_bad_email: 'Please enter a valid email address.',
			err_too_frequent: 'You must wait a few seconds between posting comments.',
			err_comment_empty: 'Your comment was not posted because it was empty!',
			err_denied: 'Your comment was not accepted.',
			err_unknown: 'Your comment was blocked for unknown reasons, please report this.',
			err_spam: 'Your comment was detected as spam.',
			err_blocked: 'Your comment was blocked by site policy.',

			/* SETTINGS */
			MAX_CHARS: 8192,
			PAGE: '',
			ON_COMMENT: function () {},
			RELATIVE_DATES: true
		};

		const l = ((window as any).hcb_user.PAGE || window.location.toString()).replace(/'/g, '%27');
		const h = 'https://www.htmlcommentbox.com';
		const s = document.createElement('script');
		s.type = 'text/javascript';
		s.src =
			h +
			'/jread?page=' +
			encodeURIComponent(l).replace('+', '%2B') +
			'&mod=%241%24wq1rdBcg%247pXLI2Nftu0UD3pl.2vzg%2F' +
			'&opts=17822&num=10&ts=1794278474055';
		document.head.appendChild(s);

		const box = document.getElementById('HCB_comment_box');
		if (box) {
			new MutationObserver(() => {
				const seen = new Set<string>();
				box.querySelectorAll('.comment').forEach((el) => {
					if (seen.has(el.id)) {
						el.remove();
					} else {
						seen.add(el.id);
					}
				});
			}).observe(box, { childList: true, subtree: true });
		}
	});
</script>

<svelte:head>
	<link
		rel="stylesheet"
		href="https://www.htmlcommentbox.com/static/skins/bootstrap/twitter-bootstrap.css?v=0"
	/>
</svelte:head>

<hr class="w-full mt-16 border-t-2 border-dotted border-lime" />

<div id="HCB_comment_box" class="mt-8 h-auto!">Loading comments...</div>

<style lang="postcss">
	@reference '$lib/styles/app.css';

	:global {
		html #HCB_comment_box {
			--hcb-font-size: 0.875rem;
			--hcb-font-size-lg: 1.125rem;
			--hcb-font-size-sm: 0.7rem;

			@media (min-width: 768px) {
				--hcb-font-size: 1rem;
				--hcb-font-size-lg: 1.25rem;
				--hcb-font-size-sm: 0.8rem;
			}

			font-family: var(--font-body) !important;
			color: bone !important;
			font-size: var(--hcb-font-size) !important;

			* {
				font-family: inherit !important;
			}

			/* links */
			a {
				color: var(--color-teal) !important;
				&:hover {
					text-decoration: underline;
				}
			}

			/* comment metadata */
			.author {
				font-family: var(--font-heading) !important;
				font-style: normal !important;
				font-weight: 300 !important;
				font-size: var(--hcb-font-size-lg) !important;
			}

			.date {
				color: var(--color-bone) !important;
				font-family: var(--font-mono) !important;
				text-transform: uppercase !important;
			}

			/* form layout */
			#HCB_comment_form_box form {
				display: flex;
				flex-wrap: wrap;
				column-gap: 12px;
			}

			.hcb-wrapper {
				flex-basis: 100% !important;
				margin-bottom: 8px !important;
			}

			/* inputs & textarea */
			#hcb_form_name,
			#hcb_form_website,
			#hcb_form_email,
			textarea {
				background-color: var(--color-night);
				border: 0.5px solid white;
				border-radius: 0 !important;
				padding: 8px;
				outline: none !important;

				&:focus {
					border-color: var(--color-teal) !important;
					box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-teal) 20%, transparent) !important;
				}
				width: 100% !important;
				box-sizing: border-box;
				font: inherit !important;
				font-size: inherit !important;
				color: white !important;

				&::placeholder {
					color: var(--color-white) !important;
					opacity: 0.6 !important;
					font: inherit !important;
					font-size: inherit !important;
				}
			}

			/* comment body */
			blockquote,
			.hcb-comment-body {
				font-family: inherit !important;
				font-size: inherit !important;
			}

			#hcb_msg {
				margin-bottom: 18px;
			}

			/* buttons */
			.btn {
				background-color: var(--color-night) !important;
				border: 0.5px solid var(--color-teal) !important;
				border-radius: 0 !important;
				padding: 4px 8px;
				font: inherit !important;
				font-size: inherit !important;
				font-family: var(--font-mono) !important;
				text-transform: uppercase !important;
				color: var(--color-white) !important;
				cursor: pointer;
				transition: background-color 0.3s ease-in-out !important;

				&:hover {
					background-color: color-mix(in srgb, var(--color-teal) 20%, transparent) !important;
				}
			}

			/* comment actions */
			.hcb-reply,
			.hcb-flag,
			.del {
				color: var(--color-teal) !important;
				font-weight: 400 !important;
				opacity: 0.8 !important;
				font-family: var(--font-mono) !important;
				text-transform: uppercase !important;

				&:hover {
					text-decoration: underline !important;
				}
			}

			.del {
				font-size: 0 !important;

				img {
					display: none;
				}

				&::before {
					content: 'delete';
					font-size: var(--hcb-font-size-sm) !important;
				}
			}

			/* comments container */
			#comments_list {
				padding: 0 !important;
				margin: 0 !important;
			}

			/* comment card */
			.comment {
				border: 2px dotted var(--color-teal) !important;
				background-color: var(--color-night) !important;
				border-radius: 0 !important;
				padding: 12px 16px;
				margin-bottom: 2rem !important;
				margin-left: 0 !important;
				margin-right: 0 !important;
				box-sizing: border-box !important;
				max-width: none !important;
				width: auto !important;

				&:last-child {
					margin-bottom: 1rem !important;
				}
			}

			/* subscribe & settings */
			#hcb_subscribe,
			small:has(#hcb_settings),
			#hcb_settings {
				display: inline-flex !important;
				align-items: center !important;
				gap: 4px !important;
				font-family: var(--font-mono) !important;
				text-transform: uppercase !important;
				font-size: var(--hcb-font-size-sm) !important;
				font-weight: 400 !important;
				color: var(--color-white) !important;
				flex-basis: auto !important;
			}

			#hcb_settings img.hcb-icon {
				display: inline-block !important;
				width: 0.8rem !important;
				height: 0.8rem !important;
			}

			/* pagination */
			p:has(> .hcb-link) {
				align-items: center;
				font-family: var(--font-mono) !important;
				text-transform: uppercase !important;
				font-size: var(--hcb-font-size) !important;

				> .hcb-link {
					display: inline-flex !important;
					align-items: center;
					cursor: pointer;
					margin-left: 0.3rem !important;

					&:hover::before {
						background-color: var(--color-lime);
					}

					img.hcb-icon {
						display: none !important;
					}

					&::before {
						content: '';
						display: block;
						width: 1.2rem;
						height: 1.2rem;
						background-color: var(--color-teal);
						transition: background-color 0.3s ease-in-out;
						-webkit-mask: var(--hcb-arrow) no-repeat center / contain;
						mask: var(--hcb-arrow) no-repeat center / contain;
						--hcb-arrow: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M2 8H13.5M9 4L13.5 8L9 12' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
					}

					&:has(img[alt='[prev]'])::before {
						--hcb-arrow: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M14 8H2.5M7 4L2.5 8L7 12' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
					}
				}
			}

			input[type='checkbox'] {
				accent-color: var(--color-teal) !important;
			}

			/* hidden elements */
			.home-desc,
			.hcb-like,
			.hcb-door-in,
			.hcb-door-out,
			img[alt='rss'],
			#no_comments,
			h3 {
				display: none !important;
			}
		}
	}
</style>
