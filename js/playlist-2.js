// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBs6V0yY14cuLBXB1nciZ-X0eyAiodC-Ak",
  authDomain: "patholytica.firebaseapp.com",
  databaseURL: "https://patholytica-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "patholytica",
  storageBucket: "patholytica.firebasestorage.app",
  messagingSenderId: "738430635282",
  appId: "1:738430635282:web:8451ef380447c7611137cb"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Initialize Supabase
const supabase = window.supabase.createClient(
  "https://vduqewqyvszfquntmark.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZkdXFld3F5dnN6ZnF1bnRtYXJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2MTg3MjgsImV4cCI6MjA4NTE5NDcyOH0.V2JellFmUGgYhKfW-D4CBdcBHyPztOlcgLCBdhnXj7c"
);

// Global variables
let currentUser = null;
let currentUserData = null;
let libraryData = null;
let libraryId = null;

// Get library ID from URL
const urlParams = new URLSearchParams(window.location.search);
libraryId = urlParams.get('id');

console.log('=== LIBRARY PAGE DEBUG ===');
console.log('Library ID from URL:', libraryId);

// Helper function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Load library data
async function loadLibrary() {
  const loadingState = document.getElementById('loadingState');
  const libraryContent = document.getElementById('libraryContent');
  const emptyState = document.getElementById('emptyState');
  const articlesGrid = document.getElementById('articlesGrid');

  console.log('--- Starting loadLibrary function ---');
  console.log('Loading library with ID:', libraryId);

  try {
    // Fetch library details
    console.log('Fetching library from playlists table...');
    const { data: library, error: libraryError } = await supabase
      .from('playlists')
      .select('*')
      .eq('id', libraryId)
      .single();

    console.log('Library query result:', { library, error: libraryError });

    if (libraryError) {
      console.error('❌ Error fetching library:', libraryError);
      loadingState.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }

    if (!library) {
      console.error('❌ Library not found');
      loadingState.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }

    console.log('✅ Library found successfully:', library);
    libraryData = library;

    // Fetch library creator
    console.log('Fetching library creator with user_id:', library.user_id);
    const { data: creator, error: creatorError } = await supabase
      .from('users')
      .select('user_id, username, full_name')
      .eq('user_id', library.user_id)
      .single();

    console.log('Creator query result:', { creator, error: creatorError });

    // Fetch articles in library
    console.log('Fetching playlist items...');
    const { data: playlistItems, error: itemsError } = await supabase
      .from('playlist_items')
      .select('article_id')
      .eq('playlist_id', libraryId);

    console.log('Playlist items query result:', { playlistItems, error: itemsError });

    if (itemsError) {
      console.error('❌ Error fetching playlist items:', itemsError);
      throw itemsError;
    }

    let articles = [];
    if (playlistItems && playlistItems.length > 0) {
      console.log(`Found ${playlistItems.length} playlist items`);
      const articleIds = playlistItems.map(item => item.article_id);
      console.log('Article IDs to fetch:', articleIds);
      
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .in('id', articleIds)
        .order('created_at', { ascending: false });

      console.log('Articles query result:', { articlesData, error: articlesError });

      if (articlesError) {
        console.error('❌ Error fetching articles:', articlesError);
        throw articlesError;
      }

      articles = articlesData || [];
      console.log(`Fetched ${articles.length} articles`);

      // Fetch authors for articles
      const authorIds = [...new Set(articles.map(a => a.firebase_user_id).filter(id => id))];
      console.log('Author IDs to fetch:', authorIds);
      
      let authorsMap = {};
      
      if (authorIds.length > 0) {
        const { data: authors, error: authorsError } = await supabase
          .from('users')
          .select('firebase_uid, username, full_name')
          .in('firebase_uid', authorIds);
        
        console.log('Authors query result:', { authors, error: authorsError });
        
        if (authors) {
          authors.forEach(author => {
            authorsMap[author.firebase_uid] = author;
          });
        }
      }

      articles = articles.map(article => {
        const author = authorsMap[article.firebase_user_id];
        return {
          ...article,
          author: author?.username ? `@${author.username}` : (author?.full_name || 'Anonymous')
        };
      });

      console.log('Final articles with author info:', articles);
    } else {
      console.log('No playlist items found');
    }

    console.log('✅ Successfully loaded all data, calling displayLibrary...');
    displayLibrary(library, creator, articles);

  } catch (error) {
    console.error('❌ FATAL ERROR in loadLibrary:', error);
    loadingState.style.display = 'none';
    emptyState.style.display = 'block';
  }
}

function displayLibrary(library, creator, articles) {
  console.log('--- Starting displayLibrary function ---');

  const loadingState = document.getElementById('loadingState');
  const libraryContent = document.getElementById('libraryContent');
  const articlesGrid = document.getElementById('articlesGrid');

  // Update library info
  document.getElementById('libraryTitle').textContent = library.name;
  
  if (library.description) {
    document.getElementById('libraryDescription').textContent = library.description;
    document.getElementById('libraryDescription').style.display = 'block';
  } else {
    document.getElementById('libraryDescription').style.display = 'none';
  }

  // Update author
  if (creator) {
    const authorName = creator.username ? `@${creator.username}` : (creator.full_name || 'Anonymous');
    document.getElementById('libraryAuthor').querySelector('span').textContent = authorName;
    document.getElementById('libraryAuthor').querySelector('.author-avatar').textContent = authorName.charAt(0).toUpperCase();
    document.getElementById('libraryAuthor').onclick = () => {
      window.location.href = `profile.html?username=${creator.username}`;
    };
  }

  // Update stats
  document.getElementById('articleCount').textContent = `${articles.length} article${articles.length !== 1 ? 's' : ''}`;
  document.getElementById('articleCountText').textContent = `${articles.length} article${articles.length !== 1 ? 's' : ''}`;
  
  const createdDate = new Date(library.created_at);
  document.getElementById('createdDate').textContent = createdDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Show edit button if user owns library
  if (currentUserData && currentUserData.user_id === library.user_id) {
    document.getElementById('editBtn').style.display = 'flex';
  }

  // Display articles
  if (articles.length === 0) {
    articlesGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <i class="fas fa-file-alt"></i>
        </div>
        <div class="empty-title">No articles yet</div>
        <div class="empty-text">This library doesn't have any articles yet.</div>
      </div>
    `;
  } else {
    articlesGrid.innerHTML = '';
    articles.forEach((article, index) => {
      const card = createArticleCard(article, index + 1);
      articlesGrid.appendChild(card);
    });
  }

  // Setup action buttons
  document.getElementById('playAllBtn').onclick = () => {
    if (articles.length > 0) {
      window.location.href = `article.html?id=${articles[0].id}`;
    }
  };

  document.getElementById('shareBtn').onclick = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: library.name,
        text: library.description || 'Check out this library on Patholytica',
        url: url
      });
    } else {
      navigator.clipboard.writeText(url);
      alert('Link copied to clipboard!');
    }
  };

  document.getElementById('editBtn').onclick = () => {
    window.location.href = `edit-library.html?id=${libraryId}`;
  };

  // Show content
  loadingState.style.display = 'none';
  libraryContent.style.display = 'block';
  console.log('✅ Library display complete');
}

function createArticleCard(article, number) {
  const card = document.createElement('div');
  card.className = 'article-card';
  
  const createdDate = new Date(article.created_at);
  const formattedDate = createdDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const excerpt = article.content ? article.content.substring(0, 150) + '...' : '';

  card.innerHTML = `
    <div class="article-header">
      <div class="article-number">${number}</div>
      <div class="article-info">
        <h3 class="article-title">${escapeHtml(article.title || 'Untitled')}</h3>
        <div class="article-meta">
          <div class="meta-item">
            <i class="fas fa-user"></i>
            <span>${article.author}</span>
          </div>
          <div class="meta-item">
            <i class="fas fa-calendar"></i>
            <span>${formattedDate}</span>
          </div>
          <div class="meta-item">
            <i class="fas fa-eye"></i>
            <span>${article.views || 0}</span>
          </div>
        </div>
      </div>
    </div>
    ${excerpt ? `<div class="article-excerpt">${escapeHtml(excerpt)}</div>` : ''}
    <div class="article-actions">
      <button class="article-action-btn">
        <i class="fas fa-heart"></i>
        <span>${article.likes || 0}</span>
      </button>
      <button class="article-action-btn">
        <i class="fas fa-comment"></i>
        <span>0</span>
      </button>
      <button class="article-action-btn">
        <i class="fas fa-share"></i>
        <span>Share</span>
      </button>
    </div>
  `;

  card.onclick = (e) => {
    if (!e.target.closest('.article-action-btn')) {
      window.location.href = `article.html?id=${article.id}`;
    }
  };

  return card;
}

// Check authentication and load library
onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    
    try {
      const { data: userData, error } = await supabase
        .from('users')
        .select('*')
        .eq('firebase_uid', user.uid)
        .single();
      
      if (!error) {
        currentUserData = userData;
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }
  
  // Load library regardless of auth state (public viewing)
  if (libraryId) {
    loadLibrary();
  } else {
    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('emptyState').style.display = 'block';
  }
});
